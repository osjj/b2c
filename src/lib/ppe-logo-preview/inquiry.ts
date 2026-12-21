import { z } from 'zod'
import type { Locale } from '@/i18n/routing'
import { BRANDING_METHODS, PPE_LOGO_ITEMS, type BrandingMethodId, type PpeLogoItemId } from './presets'

export const PPE_LOGO_INQUIRY_SOURCE = 'tool-ppe-logo-preview'
export const HOME_LOGO_INQUIRY_SOURCE = 'home-logo-preview'
export const PPE_LOGO_INQUIRY_STORAGE_PREFIX = 'laifappe:ppe-logo-preview:'
const DRAFT_TTL_MS = 2 * 60 * 60 * 1000
const MAX_DRAFT_LENGTH = 8000

const ITEM_IDS = ['safety-helmet', 'hi-vis-vest', 'hi-vis-jacket', 'work-gloves'] as const
const METHOD_IDS = ['pad-printing', 'decal', 'heat-transfer', 'screen-print', 'embroidery'] as const

export interface PpeLogoDesignConfig {
  itemId: PpeLogoItemId
  colorId: string
  placementId: string
  methodId: BrandingMethodId
  artworkType: 'text' | 'image'
  artworkText: string
  artworkFileName?: string
  estimatedQuantity?: string
}

export interface PpeLogoInquiryDraft {
  id: string
  createdAt: number
  locale: Locale
  config: PpeLogoDesignConfig
  message: string
}

const storedDraftSchema = z.object({
  version: z.literal(1),
  id: z.string().refine(isPpeLogoInquiryDraftId),
  createdAt: z.number().int().min(0),
  locale: z.enum(['en', 'fr', 'es']),
  config: z.object({
    itemId: z.enum(ITEM_IDS),
    colorId: z.string().min(1).max(32),
    placementId: z.string().min(1).max(32),
    methodId: z.enum(METHOD_IDS),
    artworkType: z.enum(['text', 'image']),
    artworkText: z.string().max(24),
    artworkFileName: z.string().max(120).optional(),
    estimatedQuantity: z.string().max(40).optional(),
  }).strict(),
}).strict()

export function isPpeLogoInquiryDraftId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value)
}

export function buildPpeLogoInquiryMessage(config: PpeLogoDesignConfig, locale: Locale = 'en'): string {
  const item = PPE_LOGO_ITEMS.find(entry => entry.id === config.itemId) ?? PPE_LOGO_ITEMS[0]
  const color = item.colors.find(entry => entry.id === config.colorId) ?? item.colors[0]
  const placement = item.placements.find(entry => entry.id === config.placementId) ?? item.placements[0]
  const method = BRANDING_METHODS[config.methodId] ?? BRANDING_METHODS[item.methods[0]]

  const cleanText = config.artworkText.trim().slice(0, 24)
  const cleanFile = config.artworkFileName?.trim().slice(0, 120)
  const cleanQty = config.estimatedQuantity?.trim().slice(0, 40)

  if (locale === 'fr') {
    const artworkLine = config.artworkType === 'image'
      ? (cleanFile ? `Fichier logo prêt (${cleanFile})` : 'Logo entreprise prêt (à envoyer en vectoriel / PNG)')
      : (cleanText ? `Texte « ${cleanText} »` : 'Logo entreprise (à confirmer)')

    const lines = [
      'Bonjour, merci de confirmer le prix OEM, le MOQ et le délai d’échantillon pour cet aperçu de marquage :',
      `- Produit EPI : ${item.name.fr}`,
      `- Couleur : ${color.label.fr}`,
      `- Emplacement du logo : ${placement.label.fr}`,
      `- Technique souhaitée : ${method.label.fr}`,
      `- Visuel : ${artworkLine}`,
    ]
    if (cleanQty) lines.push(`- Quantité estimée : ${cleanQty}`)
    lines.push('Note : Aperçu conceptuel uniquement — merci de confirmer la disponibilité, les teintes et la faisabilité technique.')
    return lines.join('\n')
  }

  if (locale === 'es') {
    const artworkLine = config.artworkType === 'image'
      ? (cleanFile ? `Archivo de logotipo listo (${cleanFile})` : 'Logotipo de empresa listo (se enviará en formato vectorial / PNG)')
      : (cleanText ? `Texto «${cleanText}»` : 'Logotipo de empresa (por confirmar)')

    const lines = [
      'Por favor confirme precio OEM, pedido mínimo (MOQ) y plazo de muestra para esta vista previa de marcaje:',
      `- Artículo EPP: ${item.name.es}`,
      `- Color: ${color.label.es}`,
      `- Ubicación del logotipo: ${placement.label.es}`,
      `- Técnica deseada: ${method.label.es}`,
      `- Arte / Diseño: ${artworkLine}`,
    ]
    if (cleanQty) lines.push(`- Cantidad estimada: ${cleanQty}`)
    lines.push('Nota: Vista previa conceptual únicamente — confirme disponibilidad de modelo, correspondencia de color y factibilidad técnica.')
    return lines.join('\n')
  }

  const artworkLine = config.artworkType === 'image'
    ? (cleanFile ? `Company logo file ready (${cleanFile})` : 'Company logo ready (will share vector / PNG artwork)')
    : (cleanText ? `Text "${cleanText}"` : 'Company logo (to be shared)')

  const lines = [
    'Please confirm OEM pricing, MOQ and sample lead time for this branding concept:',
    `- PPE Item: ${item.name.en}`,
    `- Color: ${color.label.en}`,
    `- Logo Placement: ${placement.label.en}`,
    `- Branding Method: ${method.label.en}`,
    `- Artwork: ${artworkLine}`,
  ]
  if (cleanQty) lines.push(`- Estimated Quantity: ${cleanQty}`)
  lines.push('Note: Concept preview only — please confirm model availability, color match and print/embroidery placement.')
  return lines.join('\n')
}

export function serializePpeLogoInquiry(
  config: PpeLogoDesignConfig,
  draftId: string,
  locale: Locale = 'en',
  now = Date.now(),
): string {
  const parsed = storedDraftSchema.safeParse({
    version: 1,
    id: draftId,
    createdAt: now,
    locale,
    config: {
      ...config,
      artworkText: config.artworkText.trim().slice(0, 24),
      artworkFileName: config.artworkFileName?.trim().slice(0, 120) || undefined,
      estimatedQuantity: config.estimatedQuantity?.trim().slice(0, 40) || undefined,
    },
  })
  if (!parsed.success) {
    throw new Error('Invalid logo preview draft payload.')
  }
  return JSON.stringify(parsed.data)
}

export function parsePpeLogoInquiry(
  raw: string | null,
  expectedId: string,
  now = Date.now(),
): PpeLogoInquiryDraft | null {
  if (!raw || raw.length > MAX_DRAFT_LENGTH || !isPpeLogoInquiryDraftId(expectedId)) return null
  try {
    const json: unknown = JSON.parse(raw)
    const parsed = storedDraftSchema.safeParse(json)
    if (!parsed.success) return null
    const data = parsed.data
    if (data.id !== expectedId) return null
    if (now - data.createdAt > DRAFT_TTL_MS || data.createdAt > now + 60_000) return null

    const item = PPE_LOGO_ITEMS.find(entry => entry.id === data.config.itemId)
    if (!item) return null
    if (!item.colors.some(c => c.id === data.config.colorId)) return null
    if (!item.placements.some(p => p.id === data.config.placementId)) return null
    if (!item.methods.includes(data.config.methodId)) return null

    return {
      id: data.id,
      createdAt: data.createdAt,
      locale: data.locale,
      config: data.config,
      message: buildPpeLogoInquiryMessage(data.config, data.locale),
    }
  } catch {
    return null
  }
}

export function savePpeLogoInquiryDraft(config: PpeLogoDesignConfig, locale: Locale = 'en'): string {
  const draftId = crypto.randomUUID()
  const serialized = serializePpeLogoInquiry(config, draftId, locale)
  window.sessionStorage.setItem(`${PPE_LOGO_INQUIRY_STORAGE_PREFIX}${draftId}`, serialized)
  return draftId
}
