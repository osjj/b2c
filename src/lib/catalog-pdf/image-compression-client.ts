export const MAX_CATALOG_IMAGE_INPUT_BYTES = 20 * 1024 * 1024
export const MAX_CATALOG_IMAGE_OUTPUT_BYTES = 5 * 1024 * 1024

const MAX_IMAGE_PIXELS = 40_000_000
const SMALL_IMAGE_BYTES = 350 * 1024
const IMAGE_OPERATION_TIMEOUT_MS = 30_000
const JPEG_QUALITY = 0.9
const LONGEST_EDGE_STEPS = [2048, 1600, 1280, 1024]

type OutputImageType = 'image/png' | 'image/jpeg'

type DecodedImage = {
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}

async function validateImageFile(file: File): Promise<'image/png' | 'image/jpeg' | 'image/webp'> {
  if (file.type !== 'image/png' && file.type !== 'image/jpeg' && file.type !== 'image/webp') {
    throw new Error('仅支持 PNG、JPEG 或 WebP 图片')
  }
  if (!file.size) throw new Error('图片文件为空，请重新选择')
  if (file.size > MAX_CATALOG_IMAGE_INPUT_BYTES) {
    throw new Error('原始图片不能超过 20 MB，请先缩小后重试')
  }

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const isPng = [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const isWebp =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50

  if (
    (file.type === 'image/png' && !isPng) ||
    (file.type === 'image/jpeg' && !isJpeg) ||
    (file.type === 'image/webp' && !isWebp)
  ) {
    throw new Error('图片内容与格式不符，请选择有效的 PNG、JPEG 或 WebP 图片')
  }

  return file.type
}

function decodeBitmap(file: File): Promise<DecodedImage> {
  return new Promise((resolve, reject) => {
    let settled = false
    const timeout = setTimeout(() => {
      settled = true
      reject(new Error('图片读取超时，请换一张图片或重试'))
    }, IMAGE_OPERATION_TIMEOUT_MS)

    Promise.resolve()
      .then(() => createImageBitmap(file, { imageOrientation: 'from-image' }))
      .then(
        (bitmap) => {
          if (settled) {
            bitmap.close()
            return
          }
          settled = true
          clearTimeout(timeout)
          resolve({
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            release: () => bitmap.close(),
          })
        },
        () => {
          if (settled) return
          settled = true
          clearTimeout(timeout)
          reject(new Error('无法读取图片，文件可能已损坏'))
        },
      )
  })
}

function encodeCanvas(canvas: HTMLCanvasElement, type: OutputImageType): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let settled = false
    const timeout = setTimeout(() => {
      settled = true
      reject(new Error('图片压缩超时'))
    }, IMAGE_OPERATION_TIMEOUT_MS)

    canvas.toBlob(
      (blob) => {
        if (settled) return
        settled = true
        clearTimeout(timeout)
        if (!blob || !blob.size) {
          reject(new Error('图片压缩失败，请重试'))
          return
        }
        resolve(blob)
      },
      type,
      type === 'image/jpeg' ? JPEG_QUALITY : undefined,
    )
  })
}

function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const pixels = ctx.getImageData(0, 0, width, height).data
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] !== 255) return true
  }
  return false
}

function replaceExtension(filename: string, type: OutputImageType): string {
  const ext = type === 'image/png' ? 'png' : 'jpg'
  return `${filename.replace(/\.[^.]*$/, '') || 'catalog-image'}.${ext}`
}

/**
 * Browser-side pre-compression before uploading to R2 (mirrors quotation image-compression.ts).
 */
export async function compressCatalogImageForUpload(file: File): Promise<File> {
  const inputType = await validateImageFile(file)
  if (file.size <= SMALL_IMAGE_BYTES && inputType !== 'image/webp') {
    return file
  }

  const decoded = await decodeBitmap(file)
  try {
    if (!decoded.width || !decoded.height || decoded.width * decoded.height > MAX_IMAGE_PIXELS) {
      throw new Error('图片分辨率过高（超过 4000 万像素），请缩小后再上传')
    }

    for (const maxEdge of LONGEST_EDGE_STEPS) {
      const longest = Math.max(decoded.width, decoded.height)
      const scale = longest > maxEdge ? maxEdge / longest : 1
      const width = Math.max(1, Math.round(decoded.width * scale))
      const height = Math.max(1, Math.round(decoded.height * scale))

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('浏览器不支持 Canvas 压缩')

      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(decoded.source, 0, 0, width, height)

      const needsAlpha =
        (inputType === 'image/png' || inputType === 'image/webp') &&
        hasTransparency(ctx, width, height)

      const outputType: OutputImageType = needsAlpha ? 'image/png' : 'image/jpeg'
      if (outputType === 'image/jpeg') {
        // Composite onto white background before JPEG encoding
        const whiteCanvas = document.createElement('canvas')
        whiteCanvas.width = width
        whiteCanvas.height = height
        const wctx = whiteCanvas.getContext('2d')
        if (wctx) {
          wctx.fillStyle = '#FFFFFF'
          wctx.fillRect(0, 0, width, height)
          wctx.drawImage(canvas, 0, 0)
          const blob = await encodeCanvas(whiteCanvas, 'image/jpeg')
          if (blob.size <= MAX_CATALOG_IMAGE_OUTPUT_BYTES) {
            return new File([blob], replaceExtension(file.name, 'image/jpeg'), {
              type: 'image/jpeg',
            })
          }
          continue
        }
      }

      const blob = await encodeCanvas(canvas, outputType)
      if (blob.size <= MAX_CATALOG_IMAGE_OUTPUT_BYTES) {
        return new File([blob], replaceExtension(file.name, outputType), { type: outputType })
      }
    }

    throw new Error('图片压缩后仍超过 5 MB，请裁剪后重新上传')
  } finally {
    decoded.release()
  }
}
