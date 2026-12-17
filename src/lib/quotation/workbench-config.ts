import { z } from 'zod'

export const WORKBENCH_SETTINGS_KEY = 'quotation.workbench.v2'
export const SEAL_WATERMARK = {
  minOpacity: 25,
  maxOpacity: 100,
  maxLength: 32,
  angle: -20,
  color: '#374151',
  sampleReference: 'QT-202612-00001-R1',
} as const

export const sealWatermarkSchema = z.object({
  enabled: z.boolean(),
  text: z.string().trim().min(1, '请填写水印文字').max(SEAL_WATERMARK.maxLength, '水印文字最多 32 个字符')
    .regex(/^[^\p{C}\p{Zl}\p{Zp}]+$/u, '水印文字只能填写一行可见文字'),
  opacity: z.number().int().min(SEAL_WATERMARK.minOpacity).max(SEAL_WATERMARK.maxOpacity),
})
export const defaultSealWatermark = sealWatermarkSchema.parse({ enabled: true, text: 'QUOTATION ONLY', opacity: 65 })

const brandImageSchema = z.object({
  dataUrl: z.string().max(1_500_000).regex(/^data:image\/(png|jpeg);base64,/),
  sha256: z.string().length(64),
})

export const quotationBrandSchema = z.object({
  companyName: z.string().trim().max(160).default('LAIFAPPE'),
  contactLine: z.string().trim().max(500).default(''),
  address: z.string().trim().max(500).optional(),
  website: z.string().trim().max(200).optional(),
  email: z.union([z.literal(''), z.string().trim().email().max(320)]).optional(),
  tagline: z.string().trim().max(160).default('PERSONAL PROTECTIVE EQUIPMENT'),
  logo: brandImageSchema.optional(),
  seal: brandImageSchema.extend({ watermarked: z.literal(true).optional() }).optional(),
})
export const workbenchSettingsSchema = z.object({
  brand: quotationBrandSchema.pick({ companyName: true, contactLine: true, address: true, website: true, email: true, tagline: true }).default({ companyName: 'LAIFAPPE', contactLine: '', tagline: 'PERSONAL PROTECTIVE EQUIPMENT' }),
  logoSourceId: z.string().uuid().nullable().default(null),
  sealSourceId: z.string().uuid().nullable().default(null),
  useSeal: z.boolean().default(false),
  sealWatermark: sealWatermarkSchema.default(defaultSealWatermark),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default('USD'),
  defaultTerms: z.string().max(4000).default(''),
}).refine((settings) => !settings.useSeal || Boolean(settings.sealSourceId), { path: ['sealSourceId'], message: '启用印章前请先上传印章图片' })
export type WorkbenchSettings = z.infer<typeof workbenchSettingsSchema>
export const defaultWorkbenchSettings = workbenchSettingsSchema.parse({})

export function quotationCurrencyMinorUnit(currency: string): number {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2 } catch { return 2 }
}

export function revisionStatusLabel(state: string): string {
  return ({ DRAFT: '草稿', READY: '草稿', FINALIZING: '文件生成中', FINALIZED: '已生成', ISSUED: '已发送', SUPERSEDED: '历史版本', VOID: '已作废' } as Record<string, string>)[state] ?? state
}
