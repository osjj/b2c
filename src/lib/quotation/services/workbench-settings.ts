import { prisma } from '@/lib/prisma'
import { defaultWorkbenchSettings, WORKBENCH_SETTINGS_KEY, workbenchSettingsSchema, type WorkbenchSettings } from '../workbench-config'
import { JORDAN_TEMPLATE_VERSION } from '../jordan-layout'
import { QuotationError } from '../errors'
import { getQuotationPrivateStorage } from '../private-storage'
import { watermarkSeal } from '../artifacts/seal-watermark'
import type { QuotationSnapshot } from '../artifacts/snapshot'

// Server-only persistence; callers must authorize before reading this configuration.
export async function readWorkbenchSettings() {
  const stored = await prisma.setting.findUnique({ where: { key: WORKBENCH_SETTINGS_KEY } })
  if (!stored) return defaultWorkbenchSettings
  return workbenchSettingsSchema.parse(stored.value)
}

// Call only for a newly claimed finalization; never when replaying/downloading formal files.
export async function refreshFinalizationBrand(snapshot: QuotationSnapshot): Promise<QuotationSnapshot> {
  if (![JORDAN_TEMPLATE_VERSION, 'presentation-v2'].includes(snapshot.templateVersion)) return snapshot
  const stored = await prisma.setting.findUnique({ where: { key: WORKBENCH_SETTINGS_KEY } })
  const settings = stored ? workbenchSettingsSchema.parse(stored.value) : defaultWorkbenchSettings
  // Older drafts may still hold the only copy of the brand if settings are absent.
  const brand = stored ? await readBrandForSnapshot(settings) : snapshot.brand
  if (!brand?.seal || !settings.sealWatermark.enabled) return { ...snapshot, brand }

  assertSeparateSeal(brand, snapshot.items)
  const seal = await watermarkSeal(brand.seal, snapshot.quotation, settings.sealWatermark)
  return { ...snapshot, brand: { ...brand, seal } }
}

function assertSeparateSeal(brand: NonNullable<QuotationSnapshot['brand']>, items: QuotationSnapshot['items'] = []) {
  const originalHash = brand.seal?.sha256
  if (!originalHash) return
  if (brand.logo?.sha256 === originalHash || items.some(item => item.images.some(image => image.sha256 === originalHash))) {
    throw new QuotationError('DOCUMENT_VALIDATION_FAILED', '公司 Logo 或产品图片与印章原图相同，请移除重复图片后再生成')
  }
}

export async function readBrandForSnapshot(settings: WorkbenchSettings) {
  async function image(id: string | null) {
    if (!id) return undefined
    const file = await prisma.quotationSourceFile.findFirst({ where: { id, securityStatus: 'CLEAN', deletedAt: null, salesQuotationId: null, contentType: { in: ['image/png', 'image/jpeg'] }, sizeBytes: { lte: 1024 * 1024 } } })
    if (!file) throw new QuotationError('FILE_NOT_CLEAN', '公司 Logo / 印章不可用，请在报价设置中重新选择不超过 1 MB 的 PNG/JPEG')
    const stored = await getQuotationPrivateStorage().get(file.objectKey, file.contentType)
    if (stored.sha256 !== file.sha256 || stored.sizeBytes !== file.sizeBytes) throw new QuotationError('DOCUMENT_VALIDATION_FAILED', '品牌图片完整性校验失败')
    return { dataUrl: `data:${file.contentType};base64,${stored.bytes.toString('base64')}`, sha256: stored.sha256 }
  }
  const [logo, seal] = await Promise.all([image(settings.logoSourceId), settings.useSeal ? image(settings.sealSourceId) : undefined])
  const brand = { ...settings.brand, logo, seal }
  if (settings.sealWatermark.enabled) assertSeparateSeal(brand)
  return brand
}
