import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import sharp from 'sharp'

import { getQuotationPrivateStorage } from '@/lib/quotation/private-storage'

export const DEFAULT_CATALOG_AI_IMAGE_MODEL = 'gpt-6.2-sol'
export const CATALOG_AI_IMAGE_MODELS = [
  { id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol（推荐）' },
  { id: 'gpt-6.1-sol', name: 'GPT-6.1 Sol' },
] as const

export type CatalogAiAspectRatio = '1:1' | '4:3' | '3:4' | '16:9' | '9:16' | 'auto'

export interface CatalogAiReferenceImage {
  url: string
  privateQuotationKey?: string
}

const MAX_REFERENCE_FETCH_BYTES = 15 * 1024 * 1024
const FETCH_TIMEOUT_MS = 20_000
const API_TIMEOUT_MS = 120_000

export function buildOpenAiResponsesUrl(endpointRaw: string): string {
  const endpoint = endpointRaw.trim()
  if (!endpoint) {
    throw new Error('未配置 OPENAI_API_ENDPOINT，无法调用 AI 图片编辑接口')
  }
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    throw new Error('OPENAI_API_ENDPOINT 格式不正确')
  }
  if (!['https:', 'http:'].includes(url.protocol)) {
    throw new Error('OPENAI_API_ENDPOINT 必须使用 http 或 https 协议')
  }
  const base = url.pathname.replace(/\/+$/, '')
  if (base.endsWith('/v1/responses')) {
    url.pathname = base
  } else if (base.endsWith('/v1/chat/completions')) {
    url.pathname = base.replace(/\/chat\/completions$/, '/responses')
  } else if (base.endsWith('/v1')) {
    url.pathname = `${base}/responses`
  } else {
    url.pathname = `${base}/v1/responses`
  }
  return url.toString()
}

export function mapAspectRatioToImageSize(aspectRatio: CatalogAiAspectRatio): string | undefined {
  switch (aspectRatio) {
    case '1:1':
      return '1024x1024'
    case '4:3':
    case '16:9':
      return '1536x1024'
    case '3:4':
    case '9:16':
      return '1024x1536'
    case 'auto':
    default:
      return undefined
  }
}

export function detectImageMimeFromBase64(b64: string): string {
  const trimmed = b64.trim()
  if (trimmed.startsWith('data:image/')) {
    const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/)
    return match?.[1] || 'image/png'
  }
  if (trimmed.startsWith('/9j/')) return 'image/jpeg'
  if (trimmed.startsWith('UklGR')) return 'image/webp'
  if (trimmed.startsWith('iVBOR')) return 'image/png'
  return 'image/png'
}

export function extractGeneratedImagesFromResponsesPayload(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object') return []
  const record = payload as Record<string, unknown>
  const output = Array.isArray(record.output) ? record.output : []
  const images: string[] = []

  for (const entry of output) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    if (item.type === 'image_generation_call' && typeof item.result === 'string' && item.result.trim()) {
      const raw = item.result.trim()
      if (raw.startsWith('data:image/') || /^https?:\/\//i.test(raw)) {
        images.push(raw)
      } else {
        const mime = detectImageMimeFromBase64(raw)
        images.push(`data:${mime};base64,${raw}`)
      }
      continue
    }

    // Fallback: inspect message content parts in case a gateway returns markdown/data URLs
    if (item.type === 'message' && Array.isArray(item.content)) {
      for (const part of item.content) {
        if (!part || typeof part !== 'object') continue
        const p = part as Record<string, unknown>
        if (typeof p.image_url === 'string' && p.image_url.trim()) {
          images.push(p.image_url.trim())
        } else if (typeof p.text === 'string') {
          const dataMatches = p.text.match(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g)
          if (dataMatches) {
            images.push(...dataMatches)
          }
        }
      }
    }
  }

  return Array.from(new Set(images))
}

async function loadReferenceBytes(ref: CatalogAiReferenceImage): Promise<Buffer | null> {
  if (ref.privateQuotationKey) {
    try {
      const storage = getQuotationPrivateStorage()
      const obj = await storage.get(ref.privateQuotationKey, 'image/jpeg', {
        maxBytes: MAX_REFERENCE_FETCH_BYTES,
      })
      return obj.bytes
    } catch {
      return null
    }
  }

  const trimmed = ref.url.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('data:image/')) {
    const comma = trimmed.indexOf(',')
    if (comma === -1) return null
    return Buffer.from(trimmed.slice(comma + 1), 'base64')
  }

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
      const arr = await res.arrayBuffer()
      if (!arr.byteLength || arr.byteLength > MAX_REFERENCE_FETCH_BYTES) return null
      return Buffer.from(arr)
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  return null
}

async function normalizeReferenceToDataUrl(ref: CatalogAiReferenceImage): Promise<string | null> {
  const bytes = await loadReferenceBytes(ref)
  if (!bytes || !bytes.length) return null

  try {
    const normalized = await sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'none' })
      .rotate()
      .resize({ width: 1536, height: 1536, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#FFFFFF' })
      .jpeg({ quality: 90 })
      .toBuffer()
    return `data:image/jpeg;base64,${normalized.toString('base64')}`
  } catch {
    return null
  }
}

export function buildCatalogAiEditInstruction(input: {
  prompt: string
  productName?: string
  hasReferenceImages: boolean
}): string {
  const lines: string[] = []
  lines.push(
    'You are a commercial product studio photo editor. Use the image_generation tool to output ONE clean, high-resolution product photograph directly.',
  )
  if (input.productName?.trim()) {
    lines.push(`Product context: ${input.productName.trim()}.`)
  }
  if (input.hasReferenceImages) {
    lines.push(
      'CRITICAL: Faithfully preserve the exact product identity, silhouette, proportions, materials, structural details, and color from the attached reference image(s). Only apply the requested background, lighting, cleanup, angle, or styling edits.',
    )
  }
  lines.push(`Editing instructions: ${input.prompt.trim()}`)
  return lines.join('\n')
}

export async function generateCatalogAiEditedImages(
  input: {
    prompt: string
    productName?: string
    referenceImages?: CatalogAiReferenceImage[]
    aspectRatio?: CatalogAiAspectRatio
    count?: number
    model?: string
  },
  deps: {
    env?: Record<string, string | undefined>
    fetchImpl?: typeof fetch
  } = {},
): Promise<{ images: string[]; model: string; referenceCount: number }> {
  const env = deps.env ?? process.env
  const fetchImpl = deps.fetchImpl ?? fetch

  const apiKey = env.OPENAI_API_KEY?.trim()
  const endpoint = env.OPENAI_API_ENDPOINT?.trim()
  if (!apiKey || !endpoint) {
    throw new Error('服务端未配置 OPENAI_API_ENDPOINT 或 OPENAI_API_KEY')
  }

  const responsesUrl = buildOpenAiResponsesUrl(endpoint)
  const model =
    input.model?.trim() ||
    env.CATALOG_AI_IMAGE_MODEL?.trim() ||
    DEFAULT_CATALOG_AI_IMAGE_MODEL
  const aspectRatio = input.aspectRatio ?? '1:1'
  const size = mapAspectRatioToImageSize(aspectRatio)
  const count = Math.min(2, Math.max(1, input.count ?? 1))

  const refs = (input.referenceImages ?? []).slice(0, 4)
  const resolvedRefs = (await Promise.all(refs.map((r) => normalizeReferenceToDataUrl(r)))).filter(
    (v): v is string => Boolean(v),
  )

  const instruction = buildCatalogAiEditInstruction({
    prompt: input.prompt,
    productName: input.productName,
    hasReferenceImages: resolvedRefs.length > 0,
  })

  const contentParts: Array<
    { type: 'input_text'; text: string } | { type: 'input_image'; image_url: string }
  > = [{ type: 'input_text', text: instruction }]

  for (const dataUrl of resolvedRefs) {
    contentParts.push({ type: 'input_image', image_url: dataUrl })
  }

  const imageTool: Record<string, unknown> = { type: 'image_generation' }
  if (size) {
    imageTool.size = size
  }

  const runOnce = async (): Promise<string[]> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS)
    try {
      const res = await fetchImpl(responsesUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          input: [{ role: 'user', content: contentParts }],
          tools: [imageTool],
        }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const errText = await res.text().catch(() => '')
        let parsedMsg = ''
        try {
          const parsed = JSON.parse(errText) as { error?: { message?: string } }
          parsedMsg = parsed.error?.message || ''
        } catch {
          parsedMsg = errText.slice(0, 240)
        }
        throw new Error(parsedMsg || `AI 生图接口返回错误 (${res.status})`)
      }

      const data = await res.json()
      const extracted = extractGeneratedImagesFromResponsesPayload(data)
      if (!extracted.length) {
        throw new Error(`模型 ${model} 未返回图片，请补充更明确的生图指令后重试`)
      }
      return extracted
    } finally {
      clearTimeout(timer)
    }
  }

  const batches = await Promise.all(Array.from({ length: count }, () => runOnce()))
  const allImages = batches.flat()

  return {
    images: allImages,
    model,
    referenceCount: resolvedRefs.length,
  }
}
