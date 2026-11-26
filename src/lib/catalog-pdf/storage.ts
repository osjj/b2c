import { createHash } from 'node:crypto'

import { deleteObjectFromR2, uploadObjectToR2 } from '@/lib/r2'

const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL || 'https://shop.laifappe.com').replace(/\/+$/, '')

export const MAX_EXTERNAL_CATALOG_PDF_BYTES = 50 * 1024 * 1024

export function getCatalogPublicUrl(objectKey: string): string {
  return `${R2_PUBLIC_URL}/${objectKey.replace(/^\/+/, '')}`
}

export function sanitizeCatalogSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
  return cleaned || `catalog-${Date.now()}`
}

export function sanitizeCatalogFilename(input: string, fallback = 'catalog'): string {
  const base = input
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120)
  return base || fallback
}

export async function uploadCatalogAssetImage(input: {
  bytes: Buffer
  contentType: 'image/jpeg' | 'image/png'
  sha256: string
}): Promise<{ objectKey: string; publicUrl: string }> {
  const ext = input.contentType === 'image/png' ? 'png' : 'jpg'
  const objectKey = `catalog-assets/${input.sha256}.${ext}`
  await uploadObjectToR2(objectKey, input.bytes, input.contentType)
  return {
    objectKey,
    publicUrl: getCatalogPublicUrl(objectKey),
  }
}

export async function uploadGeneratedCatalogPdf(input: {
  slug: string
  version: number
  filename: string
  bytes: Buffer
  updateLatest?: boolean
}): Promise<{
  objectKey: string
  publicUrl: string
  latestObjectKey: string | null
  latestPublicUrl: string | null
  sizeBytes: number
  sha256: string
}> {
  const safeSlug = sanitizeCatalogSlug(input.slug)
  const safeName = sanitizeCatalogFilename(input.filename.replace(/\.pdf$/i, ''), safeSlug)
  const objectKey = `catalogs/${safeSlug}/v${input.version}-${safeName}.pdf`
  const sha256 = createHash('sha256').update(input.bytes).digest('hex')

  await uploadObjectToR2(objectKey, input.bytes, 'application/pdf')

  let latestObjectKey: string | null = null
  let latestPublicUrl: string | null = null
  if (input.updateLatest) {
    latestObjectKey = `catalogs/${safeSlug}/latest.pdf`
    await uploadObjectToR2(latestObjectKey, input.bytes, 'application/pdf')
    latestPublicUrl = getCatalogPublicUrl(latestObjectKey)
  }

  return {
    objectKey,
    publicUrl: getCatalogPublicUrl(objectKey),
    latestObjectKey,
    latestPublicUrl,
    sizeBytes: input.bytes.length,
    sha256,
  }
}

export async function uploadExternalCatalogPdf(input: {
  filename: string
  bytes: Buffer
}): Promise<{
  objectKey: string
  publicUrl: string
  filename: string
  sizeBytes: number
  sha256: string
}> {
  if (!input.bytes.length || input.bytes.length > MAX_EXTERNAL_CATALOG_PDF_BYTES) {
    throw new Error('PDF 文件不能为空且不能超过 50 MB')
  }
  const header = input.bytes.subarray(0, 5).toString('ascii')
  if (header !== '%PDF-') {
    throw new Error('无效的 PDF 文件格式')
  }

  const safeName = `${sanitizeCatalogFilename(input.filename.replace(/\.pdf$/i, ''), 'catalog')}.pdf`
  const sha256 = createHash('sha256').update(input.bytes).digest('hex')
  const objectKey = `catalogs/uploaded/${Date.now()}-${safeName}`

  await uploadObjectToR2(objectKey, input.bytes, 'application/pdf')

  return {
    objectKey,
    publicUrl: getCatalogPublicUrl(objectKey),
    filename: safeName,
    sizeBytes: input.bytes.length,
    sha256,
  }
}

export async function deleteCatalogR2Object(objectKey: string): Promise<void> {
  if (!objectKey.startsWith('catalogs/') && !objectKey.startsWith('catalog-assets/')) {
    throw new Error('Invalid catalog object key')
  }
  await deleteObjectFromR2(objectKey)
}
