import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import sharp from 'sharp'

import { getQuotationPrivateStorage } from '@/lib/quotation/private-storage'
import type { CatalogQualityPreset } from './types'

export const MAX_UPLOAD_INPUT_BYTES = 12 * 1024 * 1024
export const MAX_UPLOAD_OUTPUT_BYTES = 5 * 1024 * 1024
export const MAX_PDF_TOTAL_IMAGE_BYTES = 45 * 1024 * 1024
const MAX_INPUT_PIXELS = 40_000_000
const FETCH_TIMEOUT_MS = 15_000
const MAX_REMOTE_FETCH_BYTES = 15 * 1024 * 1024

export type OptimizedUploadImage = {
  bytes: Buffer
  contentType: 'image/jpeg' | 'image/png'
  sizeBytes: number
  sha256: string
  width: number
  height: number
}

export type PdfImageRole = 'cover' | 'banner' | 'compact' | 'card' | 'detail'

const PDF_PROFILES: Record<CatalogQualityPreset, Record<PdfImageRole, { maxEdge: number; quality: number }>> = {
  standard: {
    cover: { maxEdge: 1400, quality: 82 },
    banner: { maxEdge: 1200, quality: 80 },
    compact: { maxEdge: 560, quality: 76 },
    card: { maxEdge: 800, quality: 78 },
    detail: { maxEdge: 1100, quality: 82 },
  },
  print: {
    cover: { maxEdge: 2400, quality: 90 },
    banner: { maxEdge: 2000, quality: 88 },
    compact: { maxEdge: 960, quality: 86 },
    card: { maxEdge: 1400, quality: 88 },
    detail: { maxEdge: 1800, quality: 90 },
  },
}

const IMAGE_CACHE_DIR = resolve(tmpdir(), 'b2c-catalog-pdf-img-cache')

/**
 * Tier 1: Server-side upload optimization (mirrors quotation common-product-image-encoding.ts).
 */
export async function optimizeCatalogUploadImage(input: {
  bytes: Buffer
  contentType: string
}): Promise<OptimizedUploadImage> {
  if (!input.bytes.length || input.bytes.length > MAX_UPLOAD_INPUT_BYTES) {
    throw new Error('图片大小必须在 1 字节到 12 MB 之间')
  }
  if (
    input.contentType !== 'image/png' &&
    input.contentType !== 'image/jpeg' &&
    input.contentType !== 'image/webp'
  ) {
    throw new Error('仅支持 PNG、JPEG 或 WebP 格式的图片')
  }

  const pipeline = () =>
    sharp(input.bytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'none' }).timeout({ seconds: 25 })

  const meta = await pipeline().metadata()
  if (!meta.width || !meta.height || meta.width * meta.height > MAX_INPUT_PIXELS) {
    throw new Error('图片尺寸无效或超过 4000 万像素限制')
  }

  const decoded = await pipeline()
    .rotate()
    .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  let hasAlpha = false
  if (input.contentType === 'image/png' || input.contentType === 'image/webp') {
    for (let i = 3; i < decoded.data.length; i += 4) {
      if (decoded.data[i] !== 255) {
        hasAlpha = true
        break
      }
    }
  }

  for (const limit of [2048, 1600, 1280, 1024]) {
    const base = sharp(decoded.data, {
      raw: { width: decoded.info.width, height: decoded.info.height, channels: 4 },
    })
      .timeout({ seconds: 25 })
      .resize({ width: limit, height: limit, fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })

    const contentType: 'image/jpeg' | 'image/png' = hasAlpha ? 'image/png' : 'image/jpeg'
    const output =
      contentType === 'image/png'
        ? await base.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer({ resolveWithObject: true })
        : await base
            .flatten({ background: '#FFFFFF' })
            .jpeg({ quality: 88, mozjpeg: true })
            .toBuffer({ resolveWithObject: true })

    if (output.data.length <= MAX_UPLOAD_OUTPUT_BYTES) {
      return {
        bytes: output.data,
        contentType,
        sizeBytes: output.data.length,
        sha256: createHash('sha256').update(output.data).digest('hex'),
        width: output.info.width,
        height: output.info.height,
      }
    }
  }

  throw new Error('图片压缩后仍超过 5 MB，请裁剪后重新上传')
}

async function loadRawImageBytes(source: {
  url: string
  privateQuotationKey?: string
}): Promise<Buffer | null> {
  if (source.privateQuotationKey) {
    try {
      const storage = getQuotationPrivateStorage()
      const obj = await storage.get(source.privateQuotationKey, 'image/jpeg', {
        maxBytes: MAX_REMOTE_FETCH_BYTES,
      })
      return obj.bytes
    } catch {
      return null
    }
  }

  const trimmed = source.url.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('data:image/')) {
    const comma = trimmed.indexOf(',')
    if (comma === -1) return null
    return Buffer.from(trimmed.slice(comma + 1), 'base64')
  }

  // Local public/ file path like /catalog/hero.webp
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/api/')) {
    try {
      const publicRoot = resolve(process.cwd(), 'public')
      const fullPath = resolve(publicRoot, trimmed.replace(/^\/+/, ''))
      if (!fullPath.startsWith(publicRoot)) return null
      return await readFile(fullPath)
    } catch {
      return null
    }
  }

  if (/^https?:\/\//i.test(trimmed)) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
      const res = await fetch(trimmed, { signal: controller.signal })
      if (!res.ok) return null
      const len = Number(res.headers.get('content-length'))
      if (Number.isFinite(len) && len > MAX_REMOTE_FETCH_BYTES) return null
      const arr = await res.arrayBuffer()
      if (arr.byteLength > MAX_REMOTE_FETCH_BYTES) return null
      return Buffer.from(arr)
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  return null
}

/**
 * Tier 2: PDF render-time downsampling & disk caching by sha256 + role + preset.
 * Flattens onto white background and encodes compact JPEG to keep multi-page catalogs lightweight.
 */
export async function prepareCatalogPdfImage(
  source: { url: string; privateQuotationKey?: string },
  role: PdfImageRole,
  preset: CatalogQualityPreset,
): Promise<{ dataUrl: string; sizeBytes: number } | null> {
  const sourceHash = createHash('sha256')
    .update(`${source.privateQuotationKey || source.url}|${role}|${preset}`)
    .digest('hex')
  const cachePath = join(IMAGE_CACHE_DIR, `${sourceHash}.jpg`)

  try {
    const cached = await readFile(cachePath)
    if (cached.length > 0) {
      return {
        dataUrl: `data:image/jpeg;base64,${cached.toString('base64')}`,
        sizeBytes: cached.length,
      }
    }
  } catch {
    // Cache miss
  }

  const raw = await loadRawImageBytes(source)
  if (!raw || !raw.length) return null

  const profile = PDF_PROFILES[preset][role]
  try {
    const compressed = await sharp(raw, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'none' })
      .timeout({ seconds: 15 })
      .rotate()
      .resize({
        width: profile.maxEdge,
        height: profile.maxEdge,
        fit: 'inside',
        withoutEnlargement: true,
        kernel: 'lanczos3',
      })
      .flatten({ background: '#FFFFFF' })
      .toColourspace('srgb')
      .jpeg({ quality: profile.quality, mozjpeg: true })
      .toBuffer()

    try {
      await mkdir(IMAGE_CACHE_DIR, { recursive: true })
      await writeFile(cachePath, compressed)
    } catch {
      // Cache write failure is non-fatal
    }

    return {
      dataUrl: `data:image/jpeg;base64,${compressed.toString('base64')}`,
      sizeBytes: compressed.length,
    }
  } catch {
    return null
  }
}

export function assertCatalogPdfImageBudget(totalBytes: number): void {
  if (totalBytes > MAX_PDF_TOTAL_IMAGE_BYTES) {
    const mb = (totalBytes / (1024 * 1024)).toFixed(1)
    throw new Error(
      `当前目录图片压缩后总大小达 ${mb} MB，超过 45 MB 安全上限。建议切换为「标准分享版」或减少单品图片数量。`,
    )
  }
}
