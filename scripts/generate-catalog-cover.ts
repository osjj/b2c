import 'dotenv/config'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'

import { optimizeCatalogUploadImage } from '../src/lib/catalog-pdf/image-pipeline'
import { uploadCatalogAssetImage } from '../src/lib/catalog-pdf/storage'
import { parseCoverConfig } from '../src/lib/catalog-pdf/types'

const prisma = new PrismaClient()

const AI_URL =
  process.env.NEXT_PUBLIC_THIRD_PARTY_IMAGE_URL ||
  'https://grsai.dakka.com.cn/v1/draw/nano-banana'
const AI_API_KEY = process.env.NEXT_PUBLIC_THIRD_PARTY_IMAGE_API_KEY || ''
const AI_MODEL = process.env.NEXT_PUBLIC_THIRD_PARTY_IMAGE_MODEL || 'nano-banana-fast'

const PROMPT =
  'Professional commercial studio product photography of industrial personal protective equipment (PPE) arranged neatly on a dark matte slate workbench: a yellow industrial safety helmet, rugged leather steel-toe work boots, cut-resistant safety gloves, and clear safety goggles. Dramatic dark navy and subtle teal studio rim lighting, sharp editorial catalog cover photography, modern industrial aesthetic, clean horizontal composition, no text, no logos, no watermarks.'

async function generateImageUrl(): Promise<string> {
  if (!AI_API_KEY) {
    throw new Error('NEXT_PUBLIC_THIRD_PARTY_IMAGE_API_KEY is not configured in .env')
  }

  const submitRes = await fetch(AI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      prompt: PROMPT,
      aspectRatio: '4:3',
      imageSize: '1K',
      urls: [],
      webHook: '-1',
      shutProgress: true,
    }),
  })
  if (!submitRes.ok) {
    throw new Error(`Submit failed: ${submitRes.status} ${submitRes.statusText}`)
  }
  const submitJson = (await submitRes.json()) as {
    code: number
    msg?: string
    data?: { id?: string }
  }
  if (submitJson.code !== 0 || !submitJson.data?.id) {
    throw new Error(`Submit error: ${submitJson.msg || 'missing task id'}`)
  }

  const taskId = submitJson.data.id
  console.log(`Task submitted: ${taskId}`)
  const resultUrl = AI_URL.replace(/\/draw\/[^/]+$/, '/draw/result')

  for (let attempt = 0; attempt < 90; attempt++) {
    const res = await fetch(resultUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify({ id: taskId }),
    })
    if (!res.ok) throw new Error(`Poll failed: ${res.status}`)
    const result = (await res.json()) as {
      code: number
      msg?: string
      data?: {
        status: string
        results?: Array<{ url: string }>
        failure_reason?: string
        error?: string
      }
    }
    if (result.code !== 0 || !result.data) {
      throw new Error(`Poll error: ${result.msg || 'invalid response'}`)
    }
    if (result.data.status === 'succeeded') {
      const url = result.data.results?.[0]?.url
      if (!url) throw new Error('No image URL returned')
      return url
    }
    if (result.data.status === 'failed') {
      throw new Error(result.data.failure_reason || result.data.error || 'Image generation failed')
    }
    await new Promise((r) => setTimeout(r, 2000))
  }
  throw new Error('Timeout waiting for generated image')
}

async function main() {
  const generatedUrl = await generateImageUrl()
  console.log(`Generated raw image: ${generatedUrl}`)

  const imgRes = await fetch(generatedUrl)
  if (!imgRes.ok) throw new Error(`Failed to download generated image: ${imgRes.status}`)
  const rawBuf = Buffer.from(await imgRes.arrayBuffer())

  // Normalize to JPEG/PNG and optimize through our catalog upload pipeline
  const jpegBuf = await sharp(rawBuf).jpeg({ quality: 92 }).toBuffer()
  const optimized = await optimizeCatalogUploadImage({
    bytes: jpegBuf,
    contentType: 'image/jpeg',
  })

  const uploaded = await uploadCatalogAssetImage({
    bytes: optimized.bytes,
    contentType: optimized.contentType,
    sha256: optimized.sha256,
  })
  console.log(`Uploaded to R2: ${uploaded.publicUrl} (${(optimized.sizeBytes / 1024).toFixed(1)} KB)`)

  // Save a local copy under public/catalog/ as well
  const localDir = resolve(process.cwd(), 'public', 'catalog')
  await mkdir(localDir, { recursive: true })
  await writeFile(resolve(localDir, 'pdf-catalog-cover.jpg'), optimized.bytes)

  // Fill into all existing ProductCatalog records
  const catalogs = await prisma.productCatalog.findMany({
    select: { id: true, title: true, slug: true, coverConfig: true },
  })
  console.log(`Found ${catalogs.length} existing catalog(s) in DB.`)

  for (const cat of catalogs) {
    const parsed = parseCoverConfig(cat.coverConfig)
    const updatedCover = {
      ...parsed,
      coverImage: uploaded.publicUrl,
    }
    await prisma.productCatalog.update({
      where: { id: cat.id },
      data: { coverConfig: updatedCover },
    })
    console.log(`Updated catalog "${cat.title}" (${cat.id}) with new coverImage.`)
  }

  await prisma.$disconnect()
}

main().catch(async (err) => {
  console.error(err)
  await prisma.$disconnect()
  process.exit(1)
})
