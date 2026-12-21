import type { Locale } from '@/i18n/routing'
import type {
  ArtworkTextColor,
  BrandingMethodOption,
  PlacementZone,
  PpeColorOption,
  PpeLogoItemPreset,
  PpeViewSide,
} from './presets'

/**
 * Pure pixel processor that removes near-white backgrounds from an RGBA buffer
 * while keeping smooth anti-aliased edges around colored or dark artwork.
 */
export function stripWhiteBackgroundPixels(
  data: Uint8ClampedArray,
  threshold = 238,
  feather = 28,
): Uint8ClampedArray {
  const low = Math.max(0, threshold - feather)
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a === 0) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    // Preserve saturated/colorful pixels even when bright
    if (max - min > 26) continue
    if (min >= threshold) {
      data[i + 3] = 0
    } else if (min > low) {
      const factor = (threshold - min) / (threshold - low)
      data[i + 3] = Math.round(a * factor)
    }
  }
  return data
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * Runs client-side white-background removal on a local blob/image URL and
 * returns a transparent PNG data URL without touching any server.
 */
export async function removeWhiteBackgroundFromUrl(imageUrl: string): Promise<string> {
  const img = await loadImage(imageUrl)
  const maxDim = 900
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
  const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale))
  const h = Math.max(1, Math.round((img.naturalHeight || 400) * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return imageUrl

  ctx.drawImage(img, 0, 0, w, h)
  const imageData = ctx.getImageData(0, 0, w, h)
  stripWhiteBackgroundPixels(imageData.data)
  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      current = next
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

export interface SpecCardExportInput {
  locale: Locale
  item: PpeLogoItemPreset
  color: PpeColorOption
  placement: PlacementZone
  method: BrandingMethodOption
  viewSide: PpeViewSide
  box: { x: number; y: number; width: number; height: number }
  artworkImageUrl: string | null
  artworkText: string
  artworkFileName: string
  inkColor: ArtworkTextColor
  whiteBgRemoved: boolean
  estimatedQuantity: string
}

const SPEC_COPY = {
  en: {
    kicker: 'LAIFAPPE · OEM / ODM BRANDING SPEC SHEET',
    frontView: 'Front View',
    backView: 'Back View',
    color: 'Shell / Fabric Color',
    placement: 'Logo Placement',
    method: 'Branding Method',
    artwork: 'Artwork Source',
    moq: 'Typical OEM MOQ',
    qty: 'Estimated Quantity',
    qtyFallback: 'To be confirmed in RFQ',
    bgCleaned: 'White background removed',
    complianceTitle: 'COMPLIANCE & PRODUCTION NOTE',
    footerLeft: 'sales@laifappe.com  ·  www.laifappe.com',
    footerRight: 'Concept preview for internal approval',
  },
  fr: {
    kicker: 'LAIFAPPE · FICHE APERÇU MARQUAGE OEM / ODM',
    frontView: 'Vue avant',
    backView: 'Vue arrière',
    color: 'Couleur coque / tissu',
    placement: 'Emplacement du logo',
    method: 'Technique de marquage',
    artwork: 'Visuel utilisé',
    moq: 'MOQ OEM indicatif',
    qty: 'Quantité estimée',
    qtyFallback: 'À confirmer dans le devis',
    bgCleaned: 'Fond blanc supprimé',
    complianceTitle: 'NOTE CONFORMITÉ & PRODUCTION',
    footerLeft: 'sales@laifappe.com  ·  www.laifappe.com',
    footerRight: 'Aperçu conceptuel pour validation interne',
  },
  es: {
    kicker: 'LAIFAPPE · FICHA DE APROBACIÓN DE MARCAJE OEM / ODM',
    frontView: 'Vista frontal',
    backView: 'Vista posterior',
    color: 'Color de carcasa / tejido',
    placement: 'Ubicación del logotipo',
    method: 'Técnica de marcaje',
    artwork: 'Arte utilizado',
    moq: 'MOQ OEM habitual',
    qty: 'Cantidad estimada',
    qtyFallback: 'Por confirmar en cotización',
    bgCleaned: 'Fondo blanco eliminado',
    complianceTitle: 'NOTA DE CUMPLIMIENTO Y PRODUCCIÓN',
    footerLeft: 'sales@laifappe.com  ·  www.laifappe.com',
    footerRight: 'Vista previa conceptual para aprobación interna',
  },
} as const

/**
 * Renders a 1600x1000 landscape OEM Approval Spec Card PNG with the realistic
 * branded PPE mockup on the left and full technical spec sheet on the right.
 */
export async function renderSpecCardPng(input: SpecCardExportInput): Promise<string> {
  const {
    locale,
    item,
    color,
    placement,
    method,
    viewSide,
    box,
    artworkImageUrl,
    artworkText,
    artworkFileName,
    inkColor,
    whiteBgRemoved,
    estimatedQuantity,
  } = input
  const copy = SPEC_COPY[locale]

  const W = 1600
  const H = 1000
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  // Outer warm paper background
  ctx.fillStyle = '#F4EFE6'
  ctx.fillRect(0, 0, W, H)

  // Outer card frame
  const pad = 36
  const cardX = pad
  const cardY = pad
  const cardW = W - pad * 2
  const cardH = H - pad * 2
  ctx.fillStyle = '#FCFAF5'
  ctx.fillRect(cardX, cardY, cardW, cardH)
  ctx.strokeStyle = '#171410'
  ctx.lineWidth = 2
  ctx.strokeRect(cardX, cardY, cardW, cardH)
  // Top accent bar
  ctx.fillStyle = '#C83A06'
  ctx.fillRect(cardX, cardY, cardW, 7)

  // Left stage (860x860 product mockup)
  const stagePad = 34
  const stageSize = cardH - stagePad * 2 - 7
  const stageX = cardX + stagePad
  const stageY = cardY + 7 + stagePad

  const spriteSrc = viewSide === 'back' && item.backSpriteUrl ? item.backSpriteUrl : item.spriteUrl
  const sprite = await loadImage(spriteSrc)
  const quadW = sprite.naturalWidth / 2
  const quadH = sprite.naturalHeight / 2

  ctx.fillStyle = '#F4F4F1'
  ctx.fillRect(stageX, stageY, stageSize, stageSize)
  ctx.drawImage(
    sprite,
    color.col * quadW,
    color.row * quadH,
    quadW,
    quadH,
    stageX,
    stageY,
    stageSize,
    stageSize,
  )
  ctx.strokeStyle = '#DFD8CD'
  ctx.lineWidth = 1.5
  ctx.strokeRect(stageX, stageY, stageSize, stageSize)

  // Draw artwork onto stage with realistic material integration
  const boxW = (box.width / 100) * stageSize
  const boxH = (box.height / 100) * stageSize
  const boxCenterX = stageX + (box.x / 100) * stageSize
  const boxCenterY = stageY + (box.y / 100) * stageSize
  const boxLeft = boxCenterX - boxW / 2
  const boxTop = boxCenterY - boxH / 2

  const isLightSurface = color.recommendedTextColor === '#111827'
  ctx.save()
  if (method.id === 'embroidery') {
    ctx.shadowColor = 'rgba(15, 15, 15, 0.34)'
    ctx.shadowBlur = 2.5
    ctx.shadowOffsetX = 1.2
    ctx.shadowOffsetY = 1.4
  } else if (method.id === 'pad-printing') {
    ctx.globalAlpha = 0.94
  } else {
    ctx.globalAlpha = 0.93
  }

  if (artworkImageUrl) {
    const logoImg = await loadImage(artworkImageUrl)
    const scale = Math.min(boxW / (logoImg.naturalWidth || 1), boxH / (logoImg.naturalHeight || 1))
    const drawW = (logoImg.naturalWidth || 1) * scale
    const drawH = (logoImg.naturalHeight || 1) * scale
    if (isLightSurface && method.id !== 'embroidery') {
      ctx.globalCompositeOperation = 'multiply'
    }
    ctx.drawImage(
      logoImg,
      boxLeft + (boxW - drawW) / 2,
      boxTop + (boxH - drawH) / 2,
      drawW,
      drawH,
    )
  } else if (artworkText.trim()) {
    const textValue = artworkText.trim()
    const fontSize = Math.max(14, Math.min(boxH * 0.72, (boxW / Math.max(textValue.length, 3)) * 1.42))
    if (isLightSurface && inkColor !== '#FFFFFF' && method.id !== 'embroidery') {
      ctx.globalCompositeOperation = 'multiply'
    }
    ctx.fillStyle = inkColor
    ctx.font = `800 ${Math.round(fontSize)}px Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (method.id === 'embroidery') {
      ctx.lineWidth = Math.max(1, fontSize * 0.04)
      ctx.strokeStyle = inkColor === '#FFFFFF' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.28)'
      ctx.strokeText(textValue, boxCenterX, boxCenterY, boxW)
    }
    ctx.fillText(textValue, boxCenterX, boxCenterY, boxW)
  }
  ctx.restore()

  // View badge on top-left of mockup stage
  const viewLabel = viewSide === 'back' ? copy.backView : copy.frontView
  ctx.fillStyle = 'rgba(23, 20, 16, 0.86)'
  ctx.fillRect(stageX + 16, stageY + 16, 128, 32)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 14px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(viewLabel.toUpperCase(), stageX + 80, stageY + 32)

  // Right spec sheet column
  const rightX = stageX + stageSize + 36
  const rightW = cardX + cardW - rightX - 34
  let cursorY = stageY + 8

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#C83A06'
  ctx.font = '800 14px Arial, sans-serif'
  ctx.fillText(copy.kicker, rightX, cursorY)
  cursorY += 28

  ctx.fillStyle = '#171410'
  ctx.font = '800 34px Arial, sans-serif'
  ctx.fillText(item.name[locale], rightX, cursorY, rightW)
  cursorY += 44

  ctx.fillStyle = '#5B5248'
  ctx.font = '500 16px Arial, sans-serif'
  ctx.fillText(item.subtitle[locale], rightX, cursorY, rightW)
  cursorY += 34

  // Horizontal rule
  ctx.fillStyle = '#D9D2C7'
  ctx.fillRect(rightX, cursorY, rightW, 1.5)
  cursorY += 22

  const artworkDesc = artworkImageUrl
    ? `${artworkFileName || 'Custom logo'}${whiteBgRemoved ? ` (${copy.bgCleaned})` : ''}`
    : (artworkText.trim() ? `"${artworkText.trim()}"` : 'Company logo')

  const rows: Array<{ label: string; value: string; swatch?: PpeColorOption }> = [
    { label: copy.color, value: color.label[locale], swatch: color },
    { label: copy.placement, value: `${placement.label[locale]} · ${viewLabel}` },
    { label: copy.method, value: method.label[locale] },
    { label: copy.artwork, value: artworkDesc },
    { label: copy.moq, value: item.typicalMoq[locale] },
    { label: copy.qty, value: estimatedQuantity.trim() || copy.qtyFallback },
  ]

  for (const row of rows) {
    ctx.fillStyle = '#6B6156'
    ctx.font = '700 12px Arial, sans-serif'
    ctx.fillText(row.label.toUpperCase(), rightX, cursorY)
    cursorY += 20

    let valueX = rightX
    if (row.swatch) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(rightX + 9, cursorY + 10, 9, 0, Math.PI * 2)
      ctx.fillStyle = row.swatch.swatch
      ctx.fill()
      ctx.strokeStyle = 'rgba(23,20,16,0.35)'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.restore()
      valueX = rightX + 26
    }

    ctx.fillStyle = '#171410'
    ctx.font = '700 19px Arial, sans-serif'
    ctx.fillText(row.value, valueX, cursorY, rightW - (valueX - rightX))
    cursorY += 34

    ctx.fillStyle = '#EAE4DA'
    ctx.fillRect(rightX, cursorY, rightW, 1)
    cursorY += 16
  }

  // Compliance callout box
  cursorY += 6
  ctx.font = '500 14px Arial, sans-serif'
  const noteLines = wrapLines(ctx, item.complianceNote[locale], rightW - 34).slice(0, 4)
  const boxHeight = 36 + noteLines.length * 21 + 14
  ctx.fillStyle = '#F4EFE6'
  ctx.fillRect(rightX, cursorY, rightW, boxHeight)
  ctx.fillStyle = '#C83A06'
  ctx.fillRect(rightX, cursorY, 4, boxHeight)

  ctx.fillStyle = '#933007'
  ctx.font = '800 12px Arial, sans-serif'
  ctx.fillText(copy.complianceTitle, rightX + 18, cursorY + 14)

  ctx.fillStyle = '#3F3831'
  ctx.font = '500 14px Arial, sans-serif'
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, rightX + 18, cursorY + 36 + idx * 21)
  })

  // Footer strip at bottom of right column
  const footerY = stageY + stageSize - 36
  ctx.fillStyle = '#D9D2C7'
  ctx.fillRect(rightX, footerY - 12, rightW, 1)
  ctx.fillStyle = '#171410'
  ctx.font = '700 14px Arial, sans-serif'
  ctx.fillText(copy.footerLeft, rightX, footerY)
  ctx.fillStyle = '#6B6156'
  ctx.font = '500 12.5px Arial, sans-serif'
  ctx.fillText(copy.footerRight, rightX, footerY + 20)

  return canvas.toDataURL('image/png')
}
