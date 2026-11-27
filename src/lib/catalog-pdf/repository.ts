import type { Prisma } from '@prisma/client'

import { prisma } from '@/lib/prisma'
import { sanitizeCatalogSlug } from './storage'
import {
  catalogCreateSchema,
  catalogImageRefSchema,
  catalogSpecRowSchema,
  catalogUpdateSchema,
  parseBackCoverConfig,
  parseCoverConfig,
  parseIntroConfig,
  parseLayoutConfig,
  type CatalogDTO,
  type CatalogFileDTO,
  type CatalogImageRef,
  type CatalogSectionInput,
  type CatalogSpecRow,
  type CatalogUpdateInput,
} from './types'

const catalogInclude = {
  sections: {
    orderBy: { sortOrder: 'asc' as const },
    include: {
      items: {
        orderBy: { sortOrder: 'asc' as const },
      },
    },
  },
  files: {
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.ProductCatalogInclude

type CatalogWithRelations = Prisma.ProductCatalogGetPayload<{
  include: typeof catalogInclude
}>

function parseSpecs(raw: unknown): CatalogSpecRow[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry) => catalogSpecRowSchema.safeParse(entry))
    .filter((res): res is { success: true; data: CatalogSpecRow } => res.success)
    .map((res) => res.data)
}

function parseCerts(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
}

function parseImages(raw: unknown): CatalogImageRef[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry) => catalogImageRefSchema.safeParse(entry))
    .filter((res): res is { success: true; data: CatalogImageRef } => res.success)
    .map((res) => res.data)
}

export function serializeCatalogFile(
  file: CatalogWithRelations['files'][number],
): CatalogFileDTO {
  return {
    id: file.id,
    catalogId: file.catalogId,
    source: file.source,
    version: file.version,
    qualityPreset: file.qualityPreset,
    filename: file.filename,
    objectKey: file.objectKey,
    publicUrl: file.publicUrl,
    sizeBytes: file.sizeBytes,
    pageCount: file.pageCount,
    sha256: file.sha256,
    isLatest: file.isLatest,
    notes: file.notes,
    createdBy: file.createdBy,
    createdAt: file.createdAt.toISOString(),
  }
}

export function serializeCatalog(record: CatalogWithRelations): CatalogDTO {
  const sections: CatalogSectionInput[] = record.sections.map((section) => ({
    id: section.id,
    title: section.title,
    subtitle: section.subtitle,
    description: section.description,
    bannerImage: section.bannerImage,
    layoutOverride: section.layoutOverride,
    showDividerPage: section.showDividerPage,
    sortOrder: section.sortOrder,
    items: section.items.map((item) => ({
      id: item.id,
      sourceType: item.sourceType,
      productId: item.productId,
      quotationProductId: item.quotationProductId,
      nameEn: item.nameEn,
      nameZh: item.nameZh,
      model: item.model,
      sku: item.sku,
      summary: item.summary,
      specifications: parseSpecs(item.specifications),
      certifications: parseCerts(item.certifications),
      moqText: item.moqText,
      priceText: item.priceText,
      showPrice: item.showPrice,
      productUrl: item.productUrl,
      images: parseImages(item.images),
      sortOrder: item.sortOrder,
    })),
  }))

  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    subtitle: record.subtitle,
    description: record.description,
    language: record.language,
    status: record.status,
    defaultLayout: record.defaultLayout,
    layoutConfig: parseLayoutConfig(record.layoutConfig),
    coverConfig: parseCoverConfig(record.coverConfig),
    introConfig: parseIntroConfig(record.introConfig),
    backCoverConfig: parseBackCoverConfig(record.backCoverConfig),
    currentVersion: record.currentVersion,
    showOnStorefront: record.showOnStorefront,
    createdBy: record.createdBy,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    sections,
    files: record.files.map(serializeCatalogFile),
  }
}

async function ensureUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
  const normalized = sanitizeCatalogSlug(baseSlug)
  let candidate = normalized
  let suffix = 2
  while (true) {
    const existing = await prisma.productCatalog.findUnique({
      where: { slug: candidate },
      select: { id: true },
    })
    if (!existing || existing.id === excludeId) {
      return candidate
    }
    candidate = `${normalized}-${suffix++}`
  }
}

export async function listCatalogs() {
  const rows = await prisma.productCatalog.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      sections: {
        select: {
          id: true,
          _count: { select: { items: true } },
        },
      },
      files: {
        where: { isLatest: true },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  })

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    language: row.language,
    status: row.status,
    defaultLayout: row.defaultLayout,
    currentVersion: row.currentVersion,
    showOnStorefront: row.showOnStorefront,
    coverImage: parseCoverConfig(row.coverConfig).coverImage,
    sectionCount: row.sections.length,
    itemCount: row.sections.reduce((sum, s) => sum + s._count.items, 0),
    latestFile: row.files[0] ? serializeCatalogFile(row.files[0]) : null,
    updatedAt: row.updatedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }))
}

export async function getCatalogById(id: string): Promise<CatalogDTO | null> {
  const record = await prisma.productCatalog.findUnique({
    where: { id },
    include: catalogInclude,
  })
  return record ? serializeCatalog(record) : null
}

export async function createCatalog(rawInput: unknown, createdBy: string): Promise<CatalogDTO> {
  const input = catalogCreateSchema.parse(rawInput)
  const slug = await ensureUniqueSlug(input.slug || input.title)
  const coverConfig = parseCoverConfig({
    title: input.title,
    subtitle: input.subtitle || undefined,
  })

  const created = await prisma.productCatalog.create({
    data: {
      title: input.title,
      slug,
      subtitle: input.subtitle || null,
      language: input.language,
      defaultLayout: input.defaultLayout,
      layoutConfig: parseLayoutConfig({}),
      coverConfig,
      introConfig: parseIntroConfig({}),
      backCoverConfig: parseBackCoverConfig({}),
      createdBy,
      sections: {
        create: [
          {
            title: 'Featured PPE Products',
            subtitle: 'Core industrial protection series',
            sortOrder: 0,
            showDividerPage: false,
          },
        ],
      },
    },
    include: catalogInclude,
  })

  return serializeCatalog(created)
}

export async function updateCatalog(id: string, rawInput: unknown): Promise<CatalogDTO> {
  const input: CatalogUpdateInput = catalogUpdateSchema.parse(rawInput)
  const slug = await ensureUniqueSlug(input.slug, id)

  const updated = await prisma.$transaction(async (tx) => {
    await tx.productCatalogSection.deleteMany({
      where: { catalogId: id },
    })

    return tx.productCatalog.update({
      where: { id },
      data: {
        title: input.title,
        slug,
        subtitle: input.subtitle ?? null,
        description: input.description ?? null,
        language: input.language,
        ...(input.status ? { status: input.status } : {}),
        defaultLayout: input.defaultLayout,
        ...(typeof input.showOnStorefront === 'boolean'
          ? { showOnStorefront: input.showOnStorefront }
          : {}),
        layoutConfig: input.layoutConfig,
        coverConfig: input.coverConfig,
        introConfig: input.introConfig,
        backCoverConfig: input.backCoverConfig,
        sections: {
          create: input.sections.map((section, sIdx) => ({
            title: section.title,
            subtitle: section.subtitle ?? null,
            description: section.description ?? null,
            bannerImage: section.bannerImage ?? null,
            layoutOverride: section.layoutOverride ?? null,
            showDividerPage: section.showDividerPage,
            sortOrder: sIdx,
            items: {
              create: section.items.map((item, iIdx) => ({
                sourceType: item.sourceType,
                productId: item.productId || null,
                quotationProductId: item.quotationProductId || null,
                nameEn: item.nameEn ?? null,
                nameZh: item.nameZh ?? null,
                model: item.model ?? null,
                sku: item.sku ?? null,
                summary: item.summary ?? null,
                specifications: item.specifications,
                certifications: item.certifications,
                moqText: item.moqText ?? null,
                priceText: item.priceText ?? null,
                showPrice: item.showPrice,
                productUrl: item.productUrl?.trim() || null,
                images: item.images,
                sortOrder: iIdx,
              })),
            },
          })),
        },
      },
      include: catalogInclude,
    })
  })

  return serializeCatalog(updated)
}

export async function duplicateCatalog(id: string, createdBy: string): Promise<CatalogDTO | null> {
  const source = await getCatalogById(id)
  if (!source) return null

  const newTitle = `${source.title} (Copy)`
  const newSlug = await ensureUniqueSlug(`${source.slug}-copy`)

  const created = await prisma.productCatalog.create({
    data: {
      title: newTitle,
      slug: newSlug,
      subtitle: source.subtitle,
      description: source.description,
      language: source.language,
      status: 'DRAFT',
      defaultLayout: source.defaultLayout,
      layoutConfig: source.layoutConfig,
      coverConfig: { ...source.coverConfig, title: newTitle },
      introConfig: source.introConfig,
      backCoverConfig: source.backCoverConfig,
      createdBy,
      sections: {
        create: source.sections.map((section, sIdx) => ({
          title: section.title,
          subtitle: section.subtitle ?? null,
          description: section.description ?? null,
          bannerImage: section.bannerImage ?? null,
          layoutOverride: section.layoutOverride ?? null,
          showDividerPage: section.showDividerPage,
          sortOrder: sIdx,
          items: {
            create: section.items.map((item, iIdx) => ({
              sourceType: item.sourceType,
              productId: item.productId || null,
              quotationProductId: item.quotationProductId || null,
              nameEn: item.nameEn ?? null,
              nameZh: item.nameZh ?? null,
              model: item.model ?? null,
              sku: item.sku ?? null,
              summary: item.summary ?? null,
              specifications: item.specifications,
              certifications: item.certifications,
              moqText: item.moqText ?? null,
              priceText: item.priceText ?? null,
              showPrice: item.showPrice,
              productUrl: item.productUrl?.trim() || null,
              images: item.images,
              sortOrder: iIdx,
            })),
          },
        })),
      },
    },
    include: catalogInclude,
  })

  return serializeCatalog(created)
}

export async function deleteCatalog(id: string): Promise<void> {
  await prisma.productCatalog.delete({ where: { id } })
}
