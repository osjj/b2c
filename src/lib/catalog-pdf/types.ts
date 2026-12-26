import { z } from 'zod'

import { productSourceSchema } from '../product-source'

export const catalogQualityPresetSchema = z.enum(['standard', 'print'])
export type CatalogQualityPreset = z.infer<typeof catalogQualityPresetSchema>

export const catalogPageLayoutSchema = z.enum(['GRID_12', 'GRID_9', 'GRID_6', 'GRID_4', 'GRID_2', 'DETAIL_1'])
export type CatalogPageLayout = z.infer<typeof catalogPageLayoutSchema>

export const catalogLanguageSchema = z.enum(['ENGLISH', 'CHINESE', 'BILINGUAL'])
export type CatalogLanguage = z.infer<typeof catalogLanguageSchema>

export const catalogStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
export type CatalogStatus = z.infer<typeof catalogStatusSchema>

export const catalogItemSourceSchema = z.enum([
  'STORE_PRODUCT',
  'QUOTATION_PRODUCT',
  'MANUAL',
])
export type CatalogItemSource = z.infer<typeof catalogItemSourceSchema>

export const catalogSpecRowSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(240),
})
export type CatalogSpecRow = z.infer<typeof catalogSpecRowSchema>

export const catalogImageRefSchema = z.object({
  url: z.string().trim().min(1).max(1000),
  objectKey: z.string().trim().max(500).optional(),
  privateQuotationKey: z.string().trim().max(500).optional(),
  alt: z.string().trim().max(200).optional(),
  sha256: z.string().trim().max(128).optional(),
})
export type CatalogImageRef = z.infer<typeof catalogImageRefSchema>

export const catalogThemePresetSchema = z.enum([
  'industrial_navy',
  'editorial_orange',
  'minimal_swiss',
])
export type CatalogThemePreset = z.infer<typeof catalogThemePresetSchema>

export const catalogLayoutConfigSchema = z.object({
  themePreset: catalogThemePresetSchema.default('industrial_navy'),
  primaryColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default('#132A3A'),
  accentColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default('#0E918C'),
  showCover: z.boolean().default(true),
  showIntro: z.boolean().default(true),
  showToc: z.boolean().default(false),
  showBackCover: z.boolean().default(true),
  showPrice: z.boolean().default(false),
  showMoq: z.boolean().default(true),
  showSku: z.boolean().default(true),
  showCertifications: z.boolean().default(true),
  headerText: z.string().trim().max(120).default('LAIFAPPE INDUSTRIAL PPE CATALOG'),
  footerText: z.string().trim().max(160).default('www.laifappe.com · Direct Factory Supply'),
})
export type CatalogLayoutConfig = z.infer<typeof catalogLayoutConfigSchema>

export const catalogCoverConfigSchema = z.object({
  eyebrow: z.string().trim().max(80).default('2026 PRODUCT CATALOG'),
  title: z.string().trim().max(120).default('Industrial Personal Protective Equipment'),
  subtitle: z.string().trim().max(220).default('Factory-Direct Safety Footwear, Head, Hand & Fall Protection for Global B2B Buyers'),
  coverImage: z
    .string()
    .trim()
    .max(1000)
    .default(
      'https://shop.laifappe.com/catalog-assets/05c61861d8df47a35f090fe4ea5f5f60d150df689ba88122474d70bed2029e74.jpg',
    ),
  logoUrl: z.string().trim().max(1000).default(''),
  certifications: z.array(z.string().trim().min(1).max(40)).max(8).default([
    'CE CERTIFIED',
    'EN ISO 20345',
    'ANSI / ISEA',
    'ISO 9001',
  ]),
  editionLabel: z.string().trim().max(60).default('B2B WHOLESALE & OEM EDITION'),
})
export type CatalogCoverConfig = z.infer<typeof catalogCoverConfigSchema>

export const catalogIntroConfigSchema = z.object({
  heading: z.string().trim().max(120).default('About Our Manufacturing & Quality System'),
  body: z.string().trim().max(2000).default(
    'Foshan Yuelaifa Labor Protection Products Co., Ltd. specializes in industrial PPE manufacturing and consolidated export supply. We support OEM/ODM branding, multi-category container consolidation, and pre-shipment quality inspection for construction, mining, logistics, and manufacturing buyers worldwide.'
  ),
  highlights: z.array(
    z.object({
      metric: z.string().trim().max(30),
      label: z.string().trim().max(80),
    })
  ).max(6).default([
    { metric: '15+ Yrs', label: 'PPE Export & Manufacturing Experience' },
    { metric: 'EN / ANSI', label: 'International Compliance Standards' },
    { metric: 'OEM / ODM', label: 'Custom Logo, Packaging & Sizing' },
    { metric: '100% QC', label: 'Batch Inspection Before Shipment' },
  ]),
  galleryImages: z.array(z.string().trim().min(1).max(1000)).max(3).default([]),
})
export type CatalogIntroConfig = z.infer<typeof catalogIntroConfigSchema>

export const catalogBackCoverConfigSchema = z.object({
  companyName: z.string().trim().max(160).default('Foshan Yuelaifa Labor Protection Products Co., Ltd.'),
  tagline: z.string().trim().max(200).default('Reliable Industrial PPE Supply Partner for Global Distributors & Contractors'),
  email: z.string().trim().max(120).default('sales@laifappe.com'),
  phone: z.string().trim().max(80).default('+86 138-0000-0000'),
  whatsapp: z.string().trim().max(80).default(''),
  website: z.string().trim().max(160).default('https://www.laifappe.com'),
  address: z.string().trim().max(240).default('Foshan, Guangdong, China'),
  note: z.string().trim().max(400).default('Specifications and packaging are subject to updates for continuous product improvement. Contact our sales team for latest MOQ, samples, and FOB/CIF quotations.'),
})
export type CatalogBackCoverConfig = z.infer<typeof catalogBackCoverConfigSchema>

export const catalogSourceUrlSchema = productSourceSchema.refine((value) => {
  if (!value) return true
  if (!/^https?:\/\/[^/]/i.test(value) || /[\s\\]/.test(value)) return false
  try {
    const url = new URL(value)
    return !url.username && !url.password
  } catch {
    return false
  }
}, '商品来源请填写以 http:// 或 https:// 开头的完整商品链接')

export const catalogItemInputSchema = z.object({
  id: z.string().optional(),
  sourceType: catalogItemSourceSchema.default('MANUAL'),
  productId: z.string().nullable().optional(),
  quotationProductId: z.string().nullable().optional(),
  nameEn: z.string().trim().max(200).nullable().optional(),
  nameZh: z.string().trim().max(200).nullable().optional(),
  model: z.string().trim().max(100).nullable().optional(),
  sku: z.string().trim().max(100).nullable().optional(),
  summary: z.string().trim().max(600).nullable().optional(),
  specifications: z.array(catalogSpecRowSchema).max(20).default([]),
  certifications: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
  moqText: z.string().trim().max(80).nullable().optional(),
  priceText: z.string().trim().max(80).nullable().optional(),
  showPrice: z.boolean().default(false),
  isHidden: z.boolean().default(false),
  productUrl: z.string().trim().max(500).nullable().optional(),
  sourceUrl: catalogSourceUrlSchema,
  images: z.array(catalogImageRefSchema).max(4).default([]),
  sortOrder: z.number().int().min(0).default(0),
})
export type CatalogItemInput = z.infer<typeof catalogItemInputSchema>

export const catalogSectionInputSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(600).nullable().optional(),
  bannerImage: z.string().trim().max(1000).nullable().optional(),
  layoutOverride: catalogPageLayoutSchema.nullable().optional(),
  showDividerPage: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
  items: z.array(catalogItemInputSchema).max(200).default([]),
})
export type CatalogSectionInput = z.infer<typeof catalogSectionInputSchema>

export const catalogCreateSchema = z.object({
  title: z.string().trim().min(1, '请输入目录标题').max(140),
  slug: z.string().trim().max(120).optional(),
  subtitle: z.string().trim().max(220).optional(),
  language: catalogLanguageSchema.default('ENGLISH'),
  defaultLayout: catalogPageLayoutSchema.default('GRID_4'),
})

export const catalogUpdateSchema = z.object({
  title: z.string().trim().min(1).max(140),
  slug: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(220).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  language: catalogLanguageSchema,
  status: catalogStatusSchema.optional(),
  defaultLayout: catalogPageLayoutSchema,
  showOnStorefront: z.boolean().optional(),
  layoutConfig: catalogLayoutConfigSchema,
  coverConfig: catalogCoverConfigSchema,
  introConfig: catalogIntroConfigSchema,
  backCoverConfig: catalogBackCoverConfigSchema,
  sections: z.array(catalogSectionInputSchema).max(50),
})
export type CatalogUpdateInput = z.infer<typeof catalogUpdateSchema>

export interface CatalogFileDTO {
  id: string
  catalogId: string | null
  source: 'GENERATED' | 'UPLOADED'
  version: number | null
  qualityPreset: string | null
  filename: string
  objectKey: string
  publicUrl: string
  sizeBytes: number
  pageCount: number | null
  sha256: string
  isLatest: boolean
  notes: string | null
  createdBy: string
  createdAt: string
}

export interface CatalogDTO {
  id: string
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  language: CatalogLanguage
  status: CatalogStatus
  defaultLayout: CatalogPageLayout
  layoutConfig: CatalogLayoutConfig
  coverConfig: CatalogCoverConfig
  introConfig: CatalogIntroConfig
  backCoverConfig: CatalogBackCoverConfig
  currentVersion: number
  showOnStorefront: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
  sections: CatalogSectionInput[]
  files: CatalogFileDTO[]
}

export function parseLayoutConfig(raw: unknown): CatalogLayoutConfig {
  const parsed = catalogLayoutConfigSchema.safeParse(raw ?? {})
  return parsed.success ? parsed.data : catalogLayoutConfigSchema.parse({})
}

export function parseCoverConfig(raw: unknown): CatalogCoverConfig {
  const parsed = catalogCoverConfigSchema.safeParse(raw ?? {})
  return parsed.success ? parsed.data : catalogCoverConfigSchema.parse({})
}

export function parseIntroConfig(raw: unknown): CatalogIntroConfig {
  const parsed = catalogIntroConfigSchema.safeParse(raw ?? {})
  return parsed.success ? parsed.data : catalogIntroConfigSchema.parse({})
}

export function parseBackCoverConfig(raw: unknown): CatalogBackCoverConfig {
  const parsed = catalogBackCoverConfigSchema.safeParse(raw ?? {})
  return parsed.success ? parsed.data : catalogBackCoverConfigSchema.parse({})
}
