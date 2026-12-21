'use server'

import { watchFrenchPublication } from '@/lib/french-publication'
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { revalidatePath } from 'next/cache'
import { invalidateHomeCache } from '@/lib/home-cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { isNonDefaultLocale, type AppLocale } from '@/i18n/routing'
import { projectPublishedContent, publishedLocale, publishedTranslations } from '@/lib/localized-content'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth-utils'
import {
  collectSolutionIndexNowUrls,
  scheduleIndexNowUrls,
} from '@/lib/indexnow-auto'
import type { SolutionSectionInput, SolutionSectionType } from '@/types/solution'
import type { Prisma } from '@prisma/client'
import {
  normalizeManualProductIds,
  RECOMMENDATION_MODES,
  RECOMMENDED_PPE_BLOCK_KEY,
  resolveRecommendationMode,
  withRecommendationModeForSection,
} from '@/lib/solution-recommendations'

const SECTION_TYPES = [
  'hero',
  'paragraphs',
  'list',
  'table',
  'group',
  'taskCards',
  'callout',
  'cta',
  'faq',
] as const satisfies SolutionSectionType[]

const sectionSchema = z.object({
  key: z.string().min(1, 'Section key is required'),
  type: z.enum(SECTION_TYPES),
  title: z.string().optional().nullable(),
  enabled: z.boolean().default(true),
  sort: z.coerce.number().int().optional(),
  data: z.any().default({}),
})

const solutionSchema = z.object({
  slug: z.string().min(1, 'Slug is required'),
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().optional().nullable(),
  usageScenes: z.array(z.string()).min(1, 'Usage scenes are required'),
  coverImage: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
  seoTitle: z.string().max(120).optional().nullable(),
  seoDescription: z.string().max(160).optional().nullable(),
  seoKeywords: z.string().optional().nullable(),
  recommendationMode: z.enum(RECOMMENDATION_MODES).default('rule'),
  manualProductIds: z.array(z.string()).default([]),
  sections: z.array(sectionSchema).refine(rows => new Set(rows.map(row => row.key.trim())).size === rows.length, 'Duplicate section key').default([]),
})

export type SolutionState = {
  error?: string
  errors?: Record<string, string[]>
  success?: boolean
}

// Detail pages use ISR. Invalidate a cached 404 on publication and the
// previous URL on a rename or withdrawal, even without translations.
function invalidateSolutionPages(...slugs: string[]) {
  revalidatePath('/admin/solutions')
  invalidateHomeCache('solutions')
  revalidateStorefrontPath('/solutions')
  revalidateStorefrontPath('/blog')
  for (const slug of new Set(slugs)) revalidateStorefrontPath(`/solutions/${slug}`)
}

const createId = () => {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`
}

const parseUsageScenes = (formData: FormData) => {
  const values = formData.getAll('usageScenes').filter((value) => typeof value === 'string') as string[]
  if (values.length === 1) {
    const value = values[0]?.trim()
    if (value?.startsWith('[')) {
      try {
        return JSON.parse(value)
      } catch {
        return values
      }
    }
  }
  return values
}

const parseSectionsField = (formData: FormData): unknown => {
  const value = formData.get('sections')
  if (!value || typeof value !== 'string' || value === 'null') return []
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

const parseManualProductIds = (formData: FormData): string[] => {
  const value = formData.get('manualProductIds')
  if (!value || typeof value !== 'string' || value === 'null') return []
  try {
    const parsed = JSON.parse(value)
    return normalizeManualProductIds(parsed)
  } catch {
    return []
  }
}

const normalizeSections = (sections: SolutionSectionInput[]) =>
  sections.map((section, index) => ({
    key: section.key?.trim() || `section-${index + 1}`,
    type: section.type,
    title: section.title ?? null,
    enabled: section.enabled ?? true,
    sort: typeof section.sort === 'number' ? section.sort : index,
    data: (section.data ?? {}) as unknown as Prisma.InputJsonValue,
  }))

// Get all solutions with pagination and filters
export async function getSolutions({
  page = 1,
  limit = 10,
  skip,
  search = '',
  usageScene,
  isActive,
  activeOnly = false,
  excludeSlugs = [],
}: {
  page?: number
  limit?: number
  skip?: number
  search?: string
  usageScene?: string
  isActive?: boolean
  activeOnly?: boolean
  excludeSlugs?: string[]
} = {}, locale: AppLocale = 'en') {
  const isLocalized = isNonDefaultLocale(locale)
  const where: Prisma.SolutionWhereInput = {}
  if (isLocalized) where.translations = { some: publishedLocale(locale) }

  if (search) {
    where.OR = [
      isLocalized
        ? { translations: { some: { ...publishedLocale(locale), title: { contains: search, mode: 'insensitive' } } } }
        : { title: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
    ]
  }

  if (usageScene) {
    where.usageScenes = { has: usageScene }
  }

  if (isLocalized) {
    where.isActive = true
  } else if (typeof isActive === 'boolean') {
    where.isActive = isActive
  } else if (activeOnly) {
    where.isActive = true
  }

  if (excludeSlugs.length > 0) {
    where.slug = { notIn: excludeSlugs }
  }

  const [solutions, total] = await Promise.all([
    prisma.solution.findMany({
      where,
      include: { translations: { where: publishedTranslations, select: isLocalized ? solutionTranslationFields : { locale: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      skip: typeof skip === 'number' ? skip : (page - 1) * limit,
      take: limit,
    }),
    prisma.solution.count({ where }),
  ])

  return {
    solutions: solutions.flatMap((record) => projectPublishedContent(record, locale) ?? []),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// Get single solution by ID
export async function getSolution(id: string) {
  const solution = await prisma.solution.findUnique({
    where: { id },
    include: {
      sections: { orderBy: { sort: 'asc' } },
      productLinks: { orderBy: { sort: 'asc' } },
    },
  })

  return solution
}

// Get solution by slug (for store)
const solutionTranslationFields = { locale: true, title: true, excerpt: true, seoTitle: true, seoDescription: true, seoKeywords: true } as const

export async function getPublishedSolutionCards(locale: AppLocale = 'en') {
  const isLocalized = isNonDefaultLocale(locale)
  const records = await prisma.solution.findMany({
    where: {
      isActive: true, slug: { not: 'ppe-safety-equipment-for-construction-sites' },
      ...(isLocalized && { translations: { some: publishedLocale(locale) } }),
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true, slug: true, title: true, excerpt: true, coverImage: true, usageScenes: true,
      translations: isLocalized && { where: publishedLocale(locale), select: { title: true, excerpt: true } },
    },
  })
  return records.flatMap(({ translations, ...card }) => {
    if (locale === 'en') return [card]
    return translations[0] ? [{ ...card, ...translations[0] }] : []
  })
}

export async function getSolutionBySlug(slug: string, locale: AppLocale = 'en') {
  const isLocalized = isNonDefaultLocale(locale)
  const solution = await prisma.solution.findFirst({
    where: { slug, isActive: true, ...(isLocalized && { translations: { some: publishedLocale(locale) } }) },
    include: {
      translations: { where: publishedTranslations, select: isLocalized ? solutionTranslationFields : { locale: true } },
      sections: {
        where: isLocalized ? { translations: { some: publishedLocale(locale) } } : undefined,
        orderBy: { sort: 'asc' },
        include: { translations: isLocalized && { where: publishedLocale(locale), select: { locale: true, title: true, data: true } } },
      },
      productLinks: { orderBy: { sort: 'asc' }, select: { productId: true, blockKey: true, sort: true } },
    },
  })

  if (!solution) return null
  const localized = projectPublishedContent(solution, locale)
  if (!localized) return null
  return {
    ...localized,
    sections: locale === 'en'
      ? solution.sections
      : solution.sections.flatMap((section) => projectPublishedContent(section, locale) ?? []),
  }
}

// Create solution
export async function createSolution(
  prevState: SolutionState,
  formData: FormData
): Promise<SolutionState> {
  await requireAdmin()

  const rawData = {
    slug: formData.get('slug'),
    title: formData.get('title'),
    excerpt: formData.get('excerpt') || null,
    usageScenes: parseUsageScenes(formData),
    coverImage: formData.get('coverImage') || null,
    isActive: formData.get('isActive') === 'true',
    sortOrder: formData.get('sortOrder') || 0,
    seoTitle: formData.get('seoTitle') || null,
    seoDescription: formData.get('seoDescription') || null,
    seoKeywords: formData.get('seoKeywords') || null,
    recommendationMode: resolveRecommendationMode(formData.get('recommendationMode')),
    manualProductIds: parseManualProductIds(formData),
    sections: parseSectionsField(formData),
  }

  const result = solutionSchema.safeParse(rawData)
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors }
  }

  const data = result.data

  const existing = await prisma.solution.findUnique({
    where: { slug: data.slug },
  })
  if (existing) {
    return { error: 'Slug already exists' }
  }

  const sectionsWithMode = withRecommendationModeForSection(data.sections, data.recommendationMode)
  const normalizedSections = normalizeSections(sectionsWithMode)

  await prisma.solution.create({
    data: {
      id: createId(),
      slug: data.slug,
      title: data.title,
      excerpt: data.excerpt,
      usageScenes: data.usageScenes,
      coverImage: data.coverImage,
      isActive: data.isActive,
      sortOrder: data.sortOrder,
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
      seoKeywords: data.seoKeywords,
      sections: normalizedSections.length
        ? {
            create: normalizedSections.map((section) => ({
              id: createId(),
              sort: section.sort,
              type: section.type,
              key: section.key,
              title: section.title,
              enabled: section.enabled,
              data: section.data,
            })),
          }
        : undefined,
      productLinks:
        data.recommendationMode === 'manual' && data.manualProductIds.length
          ? {
              create: data.manualProductIds.map((productId, index) => ({
                id: createId(),
                blockKey: RECOMMENDED_PPE_BLOCK_KEY,
                productId,
                sort: index,
              })),
            }
          : undefined,
    },
  })

  scheduleIndexNowUrls(
    collectSolutionIndexNowUrls(null, {
      slug: data.slug,
      isPublic: data.isActive,
    })
  )

  invalidateSolutionPages(data.slug)
  redirect('/admin/solutions')
}

// Update solution
export async function updateSolution(
  id: string,
  prevState: SolutionState,
  formData: FormData
): Promise<SolutionState> {
  await requireAdmin()

  const rawData = {
    slug: formData.get('slug'),
    title: formData.get('title'),
    excerpt: formData.get('excerpt') || null,
    usageScenes: parseUsageScenes(formData),
    coverImage: formData.get('coverImage') || null,
    isActive: formData.get('isActive') === 'true',
    sortOrder: formData.get('sortOrder') || 0,
    seoTitle: formData.get('seoTitle') || null,
    seoDescription: formData.get('seoDescription') || null,
    seoKeywords: formData.get('seoKeywords') || null,
    recommendationMode: resolveRecommendationMode(formData.get('recommendationMode')),
    manualProductIds: parseManualProductIds(formData),
    sections: parseSectionsField(formData),
  }

  const result = solutionSchema.safeParse(rawData)
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors }
  }

  const data = result.data

  const solution = await prisma.solution.findUnique({
    where: { id },
    select: { slug: true, isActive: true },
  })
  if (!solution) {
    return { error: 'Solution not found' }
  }

  const existing = await prisma.solution.findFirst({
    where: { slug: data.slug, NOT: { id } },
  })
  if (existing) {
    return { error: 'Slug already exists' }
  }

  const sectionsWithMode = withRecommendationModeForSection(data.sections, data.recommendationMode)
  const normalizedSections = normalizeSections(sectionsWithMode)

  const refreshFrench = await watchFrenchPublication('solution', [id])
  await prisma.$transaction(async (tx) => {
    await tx.solution.update({
      where: { id },
      data: {
        slug: data.slug,
        title: data.title,
        excerpt: data.excerpt,
        usageScenes: data.usageScenes,
        coverImage: data.coverImage,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        seoKeywords: data.seoKeywords,
      },
    })

    if (formData.has('sections')) {
      await tx.solutionSection.deleteMany({ where: { solutionId: id, key: { notIn: normalizedSections.map(section => section.key) } } })
      for (const section of normalizedSections) {
        const where = { solutionId_key: { solutionId: id, key: section.key } }
        const previous = await tx.solutionSection.findUnique({ where, select: { id: true, type: true } })
        if (previous && previous.type !== section.type) {
          await tx.solutionSectionTranslation.updateMany({ where: { solutionSectionId: previous.id }, data: { status: 'DRAFT' } })
        }
        await tx.solutionSection.upsert({ where, create: { id: createId(), solutionId: id, ...section }, update: section })
      }
    }

    await tx.solutionProductLink.deleteMany({
      where: { solutionId: id, blockKey: RECOMMENDED_PPE_BLOCK_KEY },
    })

    if (data.recommendationMode === 'manual' && data.manualProductIds.length) {
      await tx.solutionProductLink.createMany({
        data: data.manualProductIds.map((productId, index) => ({
          id: createId(),
          solutionId: id,
          blockKey: RECOMMENDED_PPE_BLOCK_KEY,
          productId,
          sort: index,
        })),
      })
    }
  })

  await refreshFrench()
  scheduleIndexNowUrls(
    collectSolutionIndexNowUrls(
      { slug: solution.slug, isPublic: solution.isActive },
      { slug: data.slug, isPublic: data.isActive }
    )
  )

  invalidateSolutionPages(solution.slug, data.slug)
  redirect('/admin/solutions')
}

// Delete solution
export async function deleteSolution(id: string) {
  await requireAdmin()

  const solution = await prisma.solution.findUnique({
    where: { id },
  })

  if (!solution) {
    throw new Error('Solution not found')
  }

  const refreshFrench = await watchFrenchPublication('solution', [id])
  await prisma.solution.delete({ where: { id } })

  await refreshFrench()
  scheduleIndexNowUrls(
    collectSolutionIndexNowUrls(
      { slug: solution.slug, isPublic: solution.isActive },
      null
    )
  )

  invalidateSolutionPages(solution.slug)
}

// Toggle solution active status
export async function toggleSolutionActive(id: string) {
  await requireAdmin()

  const solution = await prisma.solution.findUnique({
    where: { id },
  })

  if (!solution) {
    throw new Error('Solution not found')
  }

  const refreshFrench = await watchFrenchPublication('solution', [id])
  await prisma.solution.update({
    where: { id },
    data: { isActive: !solution.isActive },
  })

  await refreshFrench()
  scheduleIndexNowUrls(
    collectSolutionIndexNowUrls(
      { slug: solution.slug, isPublic: solution.isActive },
      { slug: solution.slug, isPublic: !solution.isActive }
    )
  )

  invalidateSolutionPages(solution.slug)
}

// Update solutions sort order
export async function updateSolutionsOrder(solutionIds: string[]) {
  await requireAdmin()

  await prisma.$transaction(
    solutionIds.map((id, index) =>
      prisma.solution.update({
        where: { id },
        data: { sortOrder: index },
      })
    )
  )

  invalidateSolutionPages()
}
