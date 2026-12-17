import { createHash } from 'node:crypto'
import sharp from 'sharp'

import { QuotationError } from '../errors'
import { SEAL_CANVAS_SIZE as SIDE, sealWatermarkLayout } from '../seal-watermark-layout'
import { SEAL_WATERMARK, type WorkbenchSettings } from '../workbench-config'
import { quotationWatermarkFontFile } from './pdf-font'
import type { QuotationSnapshot } from './snapshot'

type Seal = NonNullable<NonNullable<QuotationSnapshot['brand']>['seal']>

const background = { r: 0, g: 0, b: 0, alpha: 0 }
const { lineWidth, lineHeight, gap } = sealWatermarkLayout(SIDE, SIDE)

async function renderLine(value: string, opacity: number) {
  // Sharp text uses Pango markup. Both the custom label and the reference are literal text.
  const escaped = value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const text = `<span foreground="${SEAL_WATERMARK.color}" alpha="${opacity}%">${escaped}</span>`
  const fontfile = await quotationWatermarkFontFile(value)
  return sharp({ text: { text, font: 'Arial Bold 96', rgba: true, ...(fontfile ? { fontfile } : {}) } })
    .resize(lineWidth, lineHeight, { fit: 'inside' })
    .png().toBuffer({ resolveWithObject: true })
}

// Only the composed pixels and their new hash leave this step. No original
// image, text object or separate watermark layer is embedded in either file.
export async function watermarkSeal(
  source: Seal,
  quotation: QuotationSnapshot['quotation'],
  settings: WorkbenchSettings['sealWatermark'],
): Promise<Seal> {
  const bytes = Buffer.from(source.dataUrl.split(',')[1], 'base64')
  if (createHash('sha256').update(bytes).digest('hex') !== source.sha256) {
    throw new QuotationError('DOCUMENT_VALIDATION_FAILED', '品牌图片完整性校验失败')
  }
  try {
    const lines = await Promise.all([settings.text, `${quotation.number}-R${quotation.revision}`]
      .map(value => renderLine(value, settings.opacity)))
    const block = await sharp({ create: { width: lineWidth, height: lineHeight * 2 + gap, channels: 4, background } })
      .composite(lines.map(({ data, info }, index) => ({
        input: data,
        left: Math.round((lineWidth - info.width) / 2),
        top: index * (lineHeight + gap) + Math.round((lineHeight - info.height) / 2),
      }))).png().toBuffer()
    const overlay = await sharp(block).rotate(SEAL_WATERMARK.angle, { background }).png().toBuffer()
    const png = await sharp(bytes, { failOn: 'warning', limitInputPixels: 40_000_000 })
      .autoOrient()
      .resize(SIDE, SIDE, { fit: 'contain', background })
      .composite([{ input: overlay, gravity: 'centre' }])
      .png().toBuffer()
    return {
      dataUrl: `data:image/png;base64,${png.toString('base64')}`,
      sha256: createHash('sha256').update(png).digest('hex'),
      watermarked: true,
    }
  } catch (error) {
    if (error instanceof QuotationError) {
      throw new QuotationError('DOCUMENT_GENERATION_FAILED', '服务器字体不支持水印文字，请设置 QUOTATION_PDF_FONT_PATH 或更换水印文字')
    }
    throw new QuotationError('DOCUMENT_GENERATION_FAILED', '印章水印合成失败，请检查印章图片、水印文字和服务器字体后重试')
  }
}
