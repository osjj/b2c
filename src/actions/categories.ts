'use server'

import { watchFrenchPublication } from '@/lib/french-publication'
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { Prisma } from '@prisma/client'
import { isNonDefaultLocale, nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'
import {
  categoryTranslation, findLocaleTranslation, getAllLocaleCategoryVisibility,
  getLocaleCategoryVisibility, overlayTranslation, visibilityFilter,
} from '@/lib/catalog-locale'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth-utils'
import {
  collectCategoryIndexNowUrls,
  scheduleIndexNowUrls,
} from '@/lib/indexnow-auto'

const categorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  slug: z.string().min(1, 'Slug is required'),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
})

function invalidateCategoryPages() {
  revalidatePath('/', 'layout')
  revalidatePath('/admin/categories')
  revalidateStorefrontPath('/products')
  revalidateStorefrontPath('/categories', 'layout')
}

export type CategoryState = {
  error?: string
  errors?: Record<string, string[]>
  success?: boolean
}

export type CategoryListItem = Prisma.CategoryGetPayload<{
  include: {
    parent: true
    _count: { select: { products: true; children: true } }
    children: true
  }
}> & {
  productRollupCount?: number
  availableLocales: AppLocale[]
}

// Get all categories
export async function getCategories({
  includeInactive = false,
  parentId,
  includeProductRollupCount = false,
}: {
  includeInactive?: boolean
  parentId?: string | null
  includeProductRollupCount?: boolean
} = {}, locale: AppLocale = 'en'): Promise<CategoryListItem[]> {
  const isLocalized = isNonDefaultLocale(locale)
  const allCoverage = await getAllLocaleCategoryVisibility()
  const coverage = isLocalized ? allCoverage[locale] : null
  const where: Prisma.CategoryWhereInput = {}
  if (coverage) where.id = { in: [...coverage.visibleIds] }

  if (!includeInactive) {
    where.isActive = true
  }

  if (parentId !== undefined) {
    where.parentId = parentId
  }

  const rows = await prisma.category.findMany({
    where,
    include: {
      translations: categoryTranslation,
      parent: { include: { translations: categoryTranslation } },
      _count: { select: {
        products: isLocalized ? { where: visibilityFilter(locale) } : true,
        children: coverage ? { where: { id: { in: [...coverage.visibleIds] } } } : true,
      } },
      children: {
        where: coverage ? { id: { in: [...coverage.visibleIds] } } : includeInactive ? {} : { isActive: true },
        include: { translations: categoryTranslation },
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { sortOrder: 'asc' },
  })

  const categories = rows.map(row => ({
    ...overlayTranslation(row, locale),
    availableLocales: ['en', ...nonDefaultLocales.filter(lang => allCoverage[lang].visibleIds.has(row.id))] as AppLocale[],
    parent: row.parent ? {
      ...overlayTranslation(row.parent, locale),
      name: isLocalized ? findLocaleTranslation(row.parent.translations, locale)?.name ?? '' : row.parent.name,
    } : null,
    children: row.children.map(child => overlayTranslation(child, locale)),
    ...(coverage && includeProductRollupCount && { productRollupCount: coverage.rollupCounts.get(row.id) ?? 0 }),
  }))
  if (!includeProductRollupCount || isLocalized) {
    return categories
  }

  const categoriesWithCounts: CategoryListItem[] = await Promise.all(
    categories.map(async (category) => {
      const subtreeIds = await getCategorySubtreeIds(category.id)
      const productRollupCount = await prisma.product.count({
        where: {
          isActive: true,
          ...(category.slug === 'other-supplies'
            ? { OR: [{ categoryId: { in: subtreeIds } }, { categoryId: null }] }
            : { categoryId: { in: subtreeIds } }),
        },
      })

      return {
        ...category,
        productRollupCount,
      }
    })
  )

  return categoriesWithCounts
}

// Get category tree (hierarchical)
export async function getCategoryTree(locale: AppLocale = 'en') {
  const categories = await getCategories({}, locale)
  const byId = new Map(categories.map(category => [category.id, category]))
  return categories.filter(category => !category.parentId).map(category => ({
    ...category,
    children: category.children.flatMap(child => byId.get(child.id) ?? []),
  }))
}

// Get single category
export async function getCategory(id: string) {
  return prisma.category.findUnique({
    where: { id },
    include: {
      parent: true,
      children: true,
      _count: { select: { products: true } },
    },
  })
}

// Get category by slug
export async function getCategoryBySlug(slug: string, locale: AppLocale = 'en') {
  const isLocalized = isNonDefaultLocale(locale)
  const allVisibility = await getAllLocaleCategoryVisibility()
  const visibility = isLocalized ? allVisibility[locale] : null
  const whereVisible: Prisma.CategoryWhereInput = visibility
    ? { id: { in: [...visibility.visibleIds] } } : { isActive: true }
  const childInclude = {
    where: whereVisible, include: { translations: categoryTranslation }, orderBy: { sortOrder: 'asc' },
  } as const
  const row = await prisma.category.findUnique({
    where: { slug, isActive: true, AND: whereVisible },
    include: {
      translations: categoryTranslation,
      parent: { include: { translations: categoryTranslation, children: childInclude } },
      children: childInclude,
    },
  })
  if (!row) return null
  const localeProductCounts = Object.fromEntries(
    nonDefaultLocales.map(lang => [lang, allVisibility[lang].rollupCounts.get(row.id) ?? 0]),
  ) as Record<NonDefaultLocale, number>
  return {
    ...overlayTranslation(row, locale),
    availableLocales: ['en', ...nonDefaultLocales.filter(lang => allVisibility[lang].visibleIds.has(row.id))] as AppLocale[],
    frenchProductCount: localeProductCounts.fr,
    localeProductCounts,
    children: row.children.map(child => overlayTranslation(child, locale)),
    parent: row.parent ? {
      ...overlayTranslation(row.parent, locale),
      name: visibility && !visibility.visibleIds.has(row.parent.id) ? '' : overlayTranslation(row.parent, locale).name,
      children: row.parent.children.map(child => overlayTranslation(child, locale)),
    } : null,
  }
}

// Collect the category and all active descendants (2 levels: children + grandchildren).
// Used by listing pages so that a parent category rolls up products from its whole subtree,
// instead of showing an empty page once products are re-assigned to more-specific subcategories.
export async function getCategorySubtreeIds(rootId: string, locale: AppLocale = 'en'): Promise<string[]> {
  if (isNonDefaultLocale(locale)) {
    const { children } = await getLocaleCategoryVisibility(locale)
    const ids = new Set([rootId])
    for (const id of ids) {
      for (const child of children.get(id) ?? []) ids.add(child)
    }
    return [...ids]
  }
  const root = await prisma.category.findUnique({
    where: { id: rootId },
    include: {
      children: {
        where: { isActive: true },
        include: {
          children: {
            where: { isActive: true },
            select: { id: true },
          },
        },
      },
    },
  })
  if (!root) return [rootId]
  const ids: string[] = [root.id]
  for (const child of root.children) {
    ids.push(child.id)
    for (const grand of child.children) {
      ids.push(grand.id)
    }
  }
  return ids
}

// Get categories by slug list
export async function getCategoriesBySlugs(
  slugs: string[],
  { includeInactive = false }: { includeInactive?: boolean } = {}, locale: AppLocale = 'en'
) {
  if (slugs.length === 0) return []

  const where: Prisma.CategoryWhereInput = { slug: { in: slugs } }
  if (!includeInactive) {
    where.isActive = true
  }
  const allCoverage = await getAllLocaleCategoryVisibility()
  if (isNonDefaultLocale(locale)) where.id = { in: [...allCoverage[locale].visibleIds] }

  const rows = await prisma.category.findMany({
    where,
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
      translations: { ...categoryTranslation, select: { locale: true, name: true } },
    },
  })
  return rows.map(row => ({
    ...overlayTranslation(row, locale),
    availableLocales: ['en', ...nonDefaultLocales.filter(lang => allCoverage[lang].visibleIds.has(row.id))] as AppLocale[],
  }))
}

// Create category
export async function createCategory(
  prevState: CategoryState,
  formData: FormData
): Promise<CategoryState> {
  await requireAdmin()

  const parentIdValue = formData.get('parentId')
  const rawData = {
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') || null,
    image: formData.get('image') || null,
    parentId: parentIdValue === 'none' || !parentIdValue ? null : parentIdValue,
    sortOrder: formData.get('sortOrder') || 0,
    isActive: formData.get('isActive') === 'true',
  }

  const result = categorySchema.safeParse(rawData)
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors }
  }

  // Check slug uniqueness
  const existing = await prisma.category.findUnique({
    where: { slug: result.data.slug },
  })
  if (existing) {
    return { error: 'Slug already exists' }
  }

  const parent = result.data.parentId
    ? await prisma.category.findUnique({
        where: { id: result.data.parentId },
        select: { slug: true, isActive: true },
      })
    : null

  await prisma.category.create({ data: result.data })

  scheduleIndexNowUrls(
    collectCategoryIndexNowUrls(null, {
      slug: result.data.slug,
      isActive: result.data.isActive,
      parent,
    })
  )

  invalidateCategoryPages()
  redirect('/admin/categories')
}

// Update category
export async function updateCategory(
  id: string,
  prevState: CategoryState,
  formData: FormData
): Promise<CategoryState> {
  await requireAdmin()

  const parentIdValue = formData.get('parentId')
  const rawData = {
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') || null,
    image: formData.get('image') || null,
    parentId: parentIdValue === 'none' || !parentIdValue ? null : parentIdValue,
    sortOrder: formData.get('sortOrder') || 0,
    isActive: formData.get('isActive') === 'true',
  }

  const result = categorySchema.safeParse(rawData)
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors }
  }

  // Check slug uniqueness (exclude current)
  const slugClash = await prisma.category.findFirst({
    where: { slug: result.data.slug, NOT: { id } },
  })
  if (slugClash) {
    return { error: 'Slug already exists' }
  }

  // Prevent setting self as parent
  if (result.data.parentId === id) {
    return { error: 'Category cannot be its own parent' }
  }

  const existingCategory = await prisma.category.findUnique({
    where: { id },
    select: {
      slug: true,
      isActive: true,
      parent: { select: { slug: true, isActive: true } },
      children: { select: { slug: true, isActive: true } },
    },
  })
  if (!existingCategory) {
    return { error: 'Category not found' }
  }

  const nextParent = result.data.parentId
    ? await prisma.category.findUnique({
        where: { id: result.data.parentId },
        select: { slug: true, isActive: true },
      })
    : null

  const refreshFrench = await watchFrenchPublication('category', [id])
  await prisma.category.update({
    where: { id },
    data: result.data,
  })

  await refreshFrench()
  const indexNowUrls = collectCategoryIndexNowUrls(
    {
      slug: existingCategory.slug,
      isActive: existingCategory.isActive,
      parent: existingCategory.parent,
    },
    {
      slug: result.data.slug,
      isActive: result.data.isActive,
      parent: nextParent,
    }
  )

  for (const child of existingCategory.children) {
    indexNowUrls.push(
      ...collectCategoryIndexNowUrls(
        {
          slug: child.slug,
          isActive: child.isActive,
          parent: {
            slug: existingCategory.slug,
            isActive: existingCategory.isActive,
          },
        },
        {
          slug: child.slug,
          isActive: child.isActive,
          parent: {
            slug: result.data.slug,
            isActive: result.data.isActive,
          },
        }
      )
    )
  }

  scheduleIndexNowUrls(indexNowUrls)

  invalidateCategoryPages()
  redirect('/admin/categories')
}

// Delete category
export async function deleteCategory(id: string) {
  await requireAdmin()

  const category = await prisma.category.findUnique({
    where: { id },
    select: {
      slug: true,
      isActive: true,
      parent: { select: { slug: true, isActive: true } },
    },
  })

  if (!category) {
    throw new Error('Category not found')
  }

  // Check for products
  const productCount = await prisma.product.count({
    where: { categoryId: id },
  })
  if (productCount > 0) {
    throw new Error('Cannot delete category with products')
  }

  // Check for children
  const childCount = await prisma.category.count({
    where: { parentId: id },
  })
  if (childCount > 0) {
    throw new Error('Cannot delete category with subcategories')
  }

  const refreshFrench = await watchFrenchPublication('category', [id])
  await prisma.category.delete({ where: { id } })

  await refreshFrench()
  scheduleIndexNowUrls(
    collectCategoryIndexNowUrls(
      {
        slug: category.slug,
        isActive: category.isActive,
        parent: category.parent,
      },
      null
    )
  )

  invalidateCategoryPages()
}

// Get categories for select dropdown
export async function getCategoriesForSelect() {
  return prisma.category.findMany({
    select: { id: true, name: true, parentId: true },
    orderBy: { name: 'asc' },
  })
}
