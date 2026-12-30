'use server'

import { watchFrenchPublication } from '@/lib/french-publication'
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { revalidatePath } from 'next/cache'
import { invalidateHomeCache } from '@/lib/home-cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { buildProductEmbeddingText, generateEmbedding } from '@/lib/embeddings'
import {
  collectProductIndexNowUrls,
  scheduleIndexNowUrls,
} from '@/lib/indexnow-auto'
import { generateUniqueProductSlug, saveLegacyProductSlug } from '@/lib/product-slug.server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth-utils'
import { isNonDefaultLocale, nonDefaultLocales, type AppLocale, type NonDefaultLocale } from '@/i18n/routing'
import {
  catalogLocalesFromTranslations, categoryTranslation, findLocaleTranslation, getLocaleCategoryVisibility,
  imageTranslation, localizeProductImage, overlayTranslation, productTranslation, publishedLocale, publishedTranslations,
  storefrontProduct, translatedVariantOptions, visibilityFilter,
} from '@/lib/catalog-locale'
import { costPriceTextSchema, productSourceSchema } from '@/lib/product-source'
import { syncProductImages } from '@/lib/product-images-write'
import { getLinkedVariantPriceChange } from '@/lib/admin-product-pricing'

const productSchema = z.object({
  productSource: productSourceSchema,
  costPriceText: costPriceTextSchema,
  name: z.string().min(1, 'Name is required'),
  slug: z.string().optional().nullable(),
  description: z.string().optional(),
  content: z.json().optional().nullable(),
  specifications: z.array(z.object({
    key: z.string().optional(),
    name: z.string(),
    value: z.string(),
  })).optional().nullable(),
  price: z.coerce.number().min(0, 'Price must be positive'),
  comparePrice: z.coerce.number().optional().nullable(),
  cost: z.coerce.number().optional().nullable(),
  sku: z.string().optional().nullable(),
  stock: z.coerce.number().int().min(0).default(0),
  categoryId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z.array(z.object({
    url: z.string(),
    alt: z.string(),
  })).optional(),
  priceTiers: z.array(z.object({
    minQuantity: z.coerce.number().int().min(1),
    maxQuantity: z.coerce.number().int().min(1).nullable(),
    price: z.coerce.number().min(0),
  })).optional().nullable(),
  // SEO Fields
  metaTitle: z.string().max(60).optional().nullable(),
  metaDescription: z.string().max(160).optional().nullable(),
  metaKeywords: z.string().optional().nullable(),
  // Open Graph titles may reasonably be longer than the SEO meta title.
  // Keep a safety limit without rejecting existing curated social titles.
  ogTitle: z.string().max(100, 'Social title must be 100 characters or fewer').optional().nullable(),
  ogDescription: z.string().max(200).optional().nullable(),
  ogImage: z.string().optional().nullable(),
  // Usage Scenes for Solution association
  usageScenes: z.array(z.string()).default([]),
})

export type ProductState = {
  error?: string
  errors?: Record<string, string[]>
  success?: boolean
}

function productDetailInclude(locale: AppLocale, alternate?: NonDefaultLocale) {
  const where = isNonDefaultLocale(locale) && publishedLocale(locale)
  const categoryFields = where && { where, select: categoryTranslation.select }
  const optionValues = where && { where, select: { locale: true, value: true } }
  return {
    // For hreflang, English only needs locale codes. Translated pages read one
    // translation body and count publication of the other supported language.
    _count: alternate ? { select: { translations: { where: publishedLocale(alternate) } } } : false,
    translations: where ? { where, select: productTranslation.select } : { where: publishedTranslations, select: { locale: true } },
    category: { include: { translations: categoryFields, parent: { include: { translations: categoryFields } } } },
    images: { orderBy: { sortOrder: 'asc' }, include: { translations: where && { where, select: imageTranslation.select } } },
    variants: { include: { translations: where && { where, select: { locale: true, name: true, options: true } } } },
    attributeValues: {
      include: {
        translations: where && { where, select: { locale: true, textValue: true } },
        attribute: {
          include: {
            translations: where && { where, select: { locale: true, name: true } },
            options: { include: { translations: optionValues } },
          },
        },
        option: { include: { translations: optionValues } },
      },
    },
    priceTiers: { orderBy: { sortOrder: 'asc' } },
  } satisfies Prisma.ProductInclude
}

// Get all products with pagination and filters
export async function getProducts({
  page = 1,
  limit = 10,
  search = '',
  categoryId = '',
  categoryIds = [],
  includeUncategorized = false,
  isActive,
  activeOnly = false,
  orderBy = 'sortOrder',
  priceDirection = 'asc',
  ids, slugs, excludeIds, usageScenes, requireImage = false,
}: {
  page?: number
  limit?: number
  search?: string
  categoryId?: string
  categoryIds?: string[]
  includeUncategorized?: boolean
  isActive?: boolean
  activeOnly?: boolean
  ids?: string[]
  slugs?: string[]
  excludeIds?: string[]
  usageScenes?: string[]
  requireImage?: boolean
  orderBy?: 'sortOrder' | 'createdAt' | 'name' | 'price' | 'featured'
  priceDirection?: 'asc' | 'desc'
} = {}, locale: AppLocale = 'en') {
  const isLocalized = isNonDefaultLocale(locale)
  const where: Prisma.ProductWhereInput = { ...visibilityFilter(locale) }
  if (ids || excludeIds) where.id = { in: ids, notIn: excludeIds }
  if (slugs) where.slug = { in: slugs }
  if (usageScenes) where.usageScenes = { hasSome: usageScenes }
  if (requireImage) where.images = { some: {} }

  if (search) {
    where.OR = [
      isLocalized
        ? { translations: { some: { ...publishedLocale(locale), name: { contains: search, mode: 'insensitive' } } } }
        : { name: { contains: search, mode: 'insensitive' } },
      { sku: { contains: search, mode: 'insensitive' } },
    ]
  }

  // Support both single categoryId and multiple categoryIds
  if (categoryIds.length > 0) {
    where.categoryId = { in: categoryIds }
  } else if (categoryId) {
    where.categoryId = categoryId
  }

  // Other Supplies includes both explicit assignments and products with no category.
  // Keep this OR separate from the name/SKU search OR so both scopes must match.
  if (includeUncategorized && where.categoryId) {
    where.AND = [{ OR: [{ categoryId: where.categoryId }, { categoryId: null }] }]
    delete where.categoryId
  }

  if (isLocalized) {
    where.isActive = true
  } else if (typeof isActive === 'boolean') {
    where.isActive = isActive
  } else if (activeOnly) {
    where.isActive = true
  }

  // Build orderBy clause
  const orderByClause: Prisma.ProductOrderByWithRelationInput | Prisma.ProductOrderByWithRelationInput[] = orderBy === 'sortOrder'
    ? [{ sortOrder: 'asc' }, { createdAt: 'desc' }]
    : orderBy === 'featured'
    ? [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }]
    : orderBy === 'name'
    ? { name: 'asc' }
    : orderBy === 'price'
    ? [{ price: priceDirection }, { id: 'asc' }]
    : { createdAt: 'desc' }

  const include = {
    _count: { select: { variants: true } },
    translations: productTranslation,
    category: { include: { translations: categoryTranslation } },
    images: { orderBy: { sortOrder: 'asc' }, take: 1, include: { translations: imageTranslation } },
    priceTiers: { orderBy: { sortOrder: 'asc' } },
  } satisfies Prisma.ProductInclude
  const window = { skip: (page - 1) * limit, take: limit }
  const [productsRaw, total, coverage] = await Promise.all([
    isLocalized && orderBy === 'name'
      ? prisma.productTranslation.findMany({
        where: { ...publishedLocale(locale), product: where },
        select: { product: { include, omit: { cost: true } } },
        orderBy: [{ name: 'asc' }, { productId: 'asc' }],
        ...window,
      }).then(rows => rows.map(row => row.product))
      : prisma.product.findMany({
      where, include, omit: { cost: true },
      orderBy: orderByClause,
      ...window,
    }),
    prisma.product.count({ where }),
    isLocalized ? getLocaleCategoryVisibility(locale) : null,
  ])

  // Convert Decimal to number for client component serialization
  const products = productsRaw.map((p) => ({
    ...storefrontProduct(p, locale),
    requiresVariantSelection: isLocalized && p._count.variants > 0,
    availableLocales: catalogLocalesFromTranslations(p.translations, p.isActive),
    images: p.images.map(image => localizeProductImage(image, locale)),
    category: p.category && (!coverage || coverage.visibleIds.has(p.category.id)) ? overlayTranslation(p.category, locale) : null,
    price: Number(p.price),
    comparePrice: p.comparePrice ? Number(p.comparePrice) : null,
    weight: p.weight ? Number(p.weight) : null,
    priceTiers: p.priceTiers.map((t) => ({
      ...t,
      price: Number(t.price),
    })),
  }))

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

// Get single product by ID
export async function getProduct(id: string) {
  await requireAdmin()
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      source: true,
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: true,
      attributeValues: {
        include: {
          attribute: true,
          option: true,
        },
      },
      priceTiers: { orderBy: { sortOrder: 'asc' } },
    },
  })

  if (!product) return null

  // Convert Decimal to number for client component serialization
  const { source, ...adminProduct } = product
  return {
    ...adminProduct,
    productSource: source?.value ?? null,
    costPriceText: source?.costPriceText ?? null,
    price: Number(product.price),
    comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
    cost: product.cost ? Number(product.cost) : null,
    weight: product.weight ? Number(product.weight) : null,
    variants: product.variants.map((v) => ({
      ...v,
      price: Number(v.price),
    })),
    priceTiers: product.priceTiers.map((t) => ({
      ...t,
      price: Number(t.price),
    })),
  }
}

// Get product by slug (for store)
export async function getProductBySlug(slug: string, locale: AppLocale = 'en') {
  const isLocalized = isNonDefaultLocale(locale)
  const alternate = isLocalized ? nonDefaultLocales.find(lang => lang !== locale) : undefined
  const include = productDetailInclude(locale, alternate)
  let product = await prisma.product.findUnique({
    where: { slug, isActive: true, ...visibilityFilter(locale) },
    include,
    omit: { cost: true },
  })

  if (!product) {
    const redirect = await prisma.productSlugRedirect.findUnique({
      where: { slug },
      select: { productId: true },
    })

    if (redirect) {
      product = await prisma.product.findUnique({
        where: { id: redirect.productId, isActive: true, ...visibilityFilter(locale) },
        include,
        omit: { cost: true },
      })
    }
  }

  if (!product) return null

  if (isLocalized && !findLocaleTranslation(product.translations, locale)) return null
  const coverage = isLocalized && product.category ? await getLocaleCategoryVisibility(locale) : null
  const { _count, ...details } = product
  const category = product.category
  const parent = category?.parent
  // Convert Decimal to number for client component serialization
  return {
    ...storefrontProduct(details, locale),
    requiresVariantSelection: isLocalized && product.variants.length > 0,
    availableLocales: catalogLocalesFromTranslations(alternate && _count?.translations > 0
      ? [...product.translations, { locale: alternate }] : product.translations),
    category: category && (!coverage || coverage.visibleIds.has(category.id)) ? {
      ...overlayTranslation(category, locale),
      parent: parent ? { ...overlayTranslation(parent, locale), name: coverage && !coverage.visibleIds.has(parent.id) ? '' : overlayTranslation(parent, locale).name } : null,
    } : null,
    images: product.images.map(image => localizeProductImage(image, locale)),
    attributeValues: product.attributeValues.filter(value => !isLocalized || Boolean(findLocaleTranslation(value.attribute.translations, locale))).map(value => ({
      ...overlayTranslation(value, locale),
      textValue: isLocalized ? findLocaleTranslation(value.translations, locale)?.textValue ?? null : value.textValue,
      attribute: {
        ...overlayTranslation(value.attribute, locale),
        options: value.attribute.options.filter(option => !isLocalized || Boolean(findLocaleTranslation(option.translations, locale)))
          .map(option => overlayTranslation(option, locale)),
      },
      option: value.option && (!isLocalized || Boolean(findLocaleTranslation(value.option.translations, locale))) ? overlayTranslation(value.option, locale) : null,
    })),
    price: Number(product.price),
    comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
    weight: product.weight ? Number(product.weight) : null,
    variants: product.variants.filter(v => !isLocalized || Boolean(findLocaleTranslation(v.translations, locale))).map(v => {
      const translation = findLocaleTranslation(v.translations, locale)
      const { values, labels } = translatedVariantOptions(v.options, translation?.options)
      return {
        ...overlayTranslation(v, locale),
        name: isLocalized ? translation?.name ?? v.sku : v.name,
        options: v.options,
        displayOptions: values,
        optionLabels: labels,
        price: Number(v.price),
      }
    }),
    priceTiers: product.priceTiers.map((t) => ({
      ...t,
      price: Number(t.price),
    })),
  }
}

// Create product
export async function createProduct(
  prevState: ProductState,
  formData: FormData
): Promise<ProductState> {
  await requireAdmin()

  const categoryIdRaw = formData.get('categoryId')
  const collectionIds = formData.getAll('collectionIds').filter(Boolean) as string[]
  const attributeValuesJson = formData.get('attributeValues')
  let attributeValues: Record<string, unknown> = {}
  if (attributeValuesJson && typeof attributeValuesJson === 'string') {
    try {
      attributeValues = JSON.parse(attributeValuesJson)
    } catch {
      // ignore parse errors
    }
  }

  const specificationsJson = formData.get('specifications')
  let specifications: unknown[] | null = null
  if (specificationsJson && typeof specificationsJson === 'string') {
    try {
      const parsed = JSON.parse(specificationsJson)
      const filtered = Array.isArray(parsed) ? parsed.filter(spec => spec?.name && spec?.value) : []
      specifications = filtered.length > 0 ? filtered : null
    } catch {
      // ignore parse errors
    }
  }

  const contentJson = formData.get('content')
  let content: unknown = null
  if (contentJson && typeof contentJson === 'string' && contentJson !== 'null') {
    try {
      const parsed = JSON.parse(contentJson)
      content = parsed?.blocks?.length > 0 ? parsed : null
    } catch {
      // ignore parse errors
    }
  }

  const priceTiersJson = formData.get('priceTiers')
  let priceTiers: z.output<typeof productSchema>['priceTiers'] = null
  if (priceTiersJson && typeof priceTiersJson === 'string') {
    try {
      const parsed = JSON.parse(priceTiersJson)
      priceTiers = parsed.length > 0 ? parsed : null
    } catch {
      // ignore parse errors
    }
  }

  const usageScenesJson = formData.get('usageScenes')
  let usageScenes: string[] = []
  if (usageScenesJson && typeof usageScenesJson === 'string') {
    try {
      usageScenes = JSON.parse(usageScenesJson)
    } catch {
      // ignore parse errors
    }
  }

  const rawData = {
    productSource: formData.has('productSource') ? formData.get('productSource') : undefined,
    costPriceText: formData.has('costPriceText') ? formData.get('costPriceText') : undefined,
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description'),
    content,
    specifications,
    price: formData.get('price'),
    comparePrice: formData.get('comparePrice') || null,
    cost: formData.get('cost') || null,
    sku: formData.get('sku') || null,
    stock: formData.get('stock') || 0,
    categoryId: categoryIdRaw && categoryIdRaw !== 'none' ? categoryIdRaw : null,
    isActive: formData.get('isActive') === 'true',
    isFeatured: formData.get('isFeatured') === 'true',
    images: (() => {
      const imagesRaw = formData.get('images') as string
      if (!imagesRaw) return []
      try {
        return JSON.parse(imagesRaw)
      } catch {
        return []
      }
    })(),
    // SEO Fields
    metaTitle: formData.get('metaTitle') || null,
    metaDescription: formData.get('metaDescription') || null,
    metaKeywords: formData.get('metaKeywords') || null,
    ogTitle: formData.get('ogTitle') || null,
    ogDescription: formData.get('ogDescription') || null,
    ogImage: formData.get('ogImage') || null,
    // Usage Scenes
    usageScenes,
  }

  const result = productSchema.safeParse(rawData)
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors }
  }

  const { productSource, costPriceText, images, specifications: validatedSpecs, content: validatedContent, categoryId, priceTiers: _priceTiers, metaTitle, metaDescription, metaKeywords, ogTitle, ogDescription, ogImage, usageScenes: validatedUsageScenes, ...productData } = result.data
  const sourceData = {
    ...(productSource !== undefined ? { value: productSource } : {}),
    ...(costPriceText !== undefined ? { costPriceText } : {}),
  }
  const normalizedSlug = await generateUniqueProductSlug(prisma, {
    name: productData.name,
    preferredSlug: productData.slug,
  })

  let createdProductId = ''

  await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        ...productData,
        source: productSource === undefined && costPriceText === undefined ? undefined : { create: sourceData },
        slug: normalizedSlug,
        category: categoryId ? { connect: { id: categoryId } } : undefined,
        content: validatedContent ?? undefined,
        specifications: validatedSpecs ?? undefined,
        usageScenes: validatedUsageScenes ?? [],
        // SEO Fields
        metaTitle: metaTitle ?? undefined,
        metaDescription: metaDescription ?? undefined,
        metaKeywords: metaKeywords ?? undefined,
        ogTitle: ogTitle ?? undefined,
        ogDescription: ogDescription ?? undefined,
        ogImage: ogImage ?? undefined,
    images: images?.length
          ? {
              create: images.map((img, index) => ({
                url: img.url,
                alt: img.alt || '',
                sortOrder: index,
              })),
            }
          : undefined,
      },
    })

    createdProductId = product.id

    // Create price tiers
    if (priceTiers && priceTiers.length > 0) {
      await tx.priceTier.createMany({
        data: priceTiers.map((tier, index) => ({
          productId: product.id,
          minQuantity: tier.minQuantity,
          maxQuantity: tier.maxQuantity,
          price: tier.price,
          sortOrder: index,
        })),
      })
    }

    // Create product collections
    if (collectionIds.length) {
      await tx.productCollection.createMany({
        data: collectionIds.map((collectionId, index) => ({
          productId: product.id,
          collectionId,
          sortOrder: index,
        })),
      })
    }

    // Create product attribute values
    if (Object.keys(attributeValues).length > 0) {
      const attributes = await tx.attribute.findMany({
        where: { id: { in: Object.keys(attributeValues) } },
      })

      for (const attr of attributes) {
        const value = attributeValues[attr.id]
        if (value === undefined || value === null || value === '') continue

        const data: Prisma.ProductAttributeValueUncheckedCreateInput = {
          productId: product.id,
          attributeId: attr.id,
        }

        switch (attr.type) {
          case 'TEXT':
          case 'TEXTAREA':
            data.textValue = String(value)
            break
          case 'SELECT':
            if (typeof value !== 'string') throw new Error('Invalid attribute option')
            data.optionId = value
            break
          case 'MULTISELECT':
            data.optionIds = Array.isArray(value) ? value : []
            break
          case 'BOOLEAN':
            data.boolValue = Boolean(value)
            break
        }

        await tx.productAttributeValue.create({ data })
      }
    }
  },
  {
    timeout: 30000, // 30 seconds timeout for complex product creation
  }
  )

  if (createdProductId) {
    after(() => updateProductEmbedding(createdProductId))
  }
  scheduleIndexNowUrls(
    collectProductIndexNowUrls(null, {
      slug: normalizedSlug,
      isPublic: productData.isActive,
    })
  )

  revalidatePath('/admin/products')
  invalidateHomeCache('products')
  revalidateStorefrontPath('/products')
  redirect('/admin/products')
}

// Update product
export async function updateProduct(
  id: string,
  prevState: ProductState,
  formData: FormData
): Promise<ProductState> {
  await requireAdmin()

  const categoryIdRaw = formData.get('categoryId')
  const collectionIds = formData.getAll('collectionIds').filter(Boolean) as string[]
  const attributeValuesJson = formData.get('attributeValues')
  let attributeValues: Record<string, unknown> = {}
  if (attributeValuesJson && typeof attributeValuesJson === 'string') {
    try {
      const parsed = z.record(z.string(), z.unknown()).safeParse(JSON.parse(attributeValuesJson))
      if (!parsed.success) return { error: 'Invalid attribute values' }
      attributeValues = parsed.data
    } catch {
      return { error: 'Invalid attribute values' }
    }
  }

  const specificationsJson = formData.get('specifications')
  let specifications: unknown[] | null = null
  if (specificationsJson && typeof specificationsJson === 'string') {
    try {
      const parsed = JSON.parse(specificationsJson)
      const filtered = Array.isArray(parsed) ? parsed.filter(spec => spec?.name && spec?.value) : []
      specifications = filtered.length > 0 ? filtered : null
    } catch {
      // ignore parse errors
    }
  }

  const contentJson = formData.get('content')
  let content: unknown = null
  if (contentJson && typeof contentJson === 'string' && contentJson !== 'null') {
    try {
      const parsed = JSON.parse(contentJson)
      content = parsed?.blocks?.length > 0 ? parsed : null
    } catch {
      // ignore parse errors
    }
  }

  const priceTiersJson = formData.get('priceTiers')
  let priceTiers: z.output<typeof productSchema>['priceTiers'] = null
  if (priceTiersJson && typeof priceTiersJson === 'string') {
    try {
      const parsed = JSON.parse(priceTiersJson)
      priceTiers = parsed.length > 0 ? parsed : null
    } catch {
      // ignore parse errors
    }
  }

  const usageScenesJson = formData.get('usageScenes')
  let usageScenes: string[] = []
  if (usageScenesJson && typeof usageScenesJson === 'string') {
    try {
      usageScenes = JSON.parse(usageScenesJson)
    } catch {
      // ignore parse errors
    }
  }

  const rawData = {
    productSource: formData.has('productSource') ? formData.get('productSource') : undefined,
    costPriceText: formData.has('costPriceText') ? formData.get('costPriceText') : undefined,
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description'),
    content,
    specifications,
    price: formData.get('price'),
    comparePrice: formData.get('comparePrice') || null,
    cost: formData.get('cost') || null,
    sku: formData.get('sku') || null,
    stock: formData.get('stock') || 0,
    categoryId: categoryIdRaw && categoryIdRaw !== 'none' ? categoryIdRaw : null,
    isActive: formData.get('isActive') === 'true',
    isFeatured: formData.get('isFeatured') === 'true',
    images: (() => {
      const imagesRaw = formData.get('images') as string
      if (!imagesRaw) return []
      try {
        return JSON.parse(imagesRaw)
      } catch {
        return null
      }
    })(),
    // SEO Fields
    metaTitle: formData.get('metaTitle') || null,
    metaDescription: formData.get('metaDescription') || null,
    metaKeywords: formData.get('metaKeywords') || null,
    ogTitle: formData.get('ogTitle') || null,
    ogDescription: formData.get('ogDescription') || null,
    ogImage: formData.get('ogImage') || null,
    // Usage Scenes
    usageScenes,
  }

  const result = productSchema.safeParse(rawData)
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors }
  }

  const { productSource, costPriceText, images, specifications: validatedSpecs, content: validatedContent, categoryId, priceTiers: _priceTiers, metaTitle, metaDescription, metaKeywords, ogTitle, ogDescription, ogImage, usageScenes: validatedUsageScenes, ...productData } = result.data
  const sourceData = {
    ...(productSource !== undefined ? { value: productSource } : {}),
    ...(costPriceText !== undefined ? { costPriceText } : {}),
  }
  const currentProduct = await prisma.product.findUnique({
    where: { id },
    select: { slug: true, isActive: true, price: true },
  })

  if (!currentProduct) {
    return { error: 'Product not found' }
  }

  const normalizedSlug = await generateUniqueProductSlug(prisma, {
    name: productData.name,
    preferredSlug: productData.slug,
    excludeProductId: id,
  })

  const refreshFrench = await watchFrenchPublication('product', [id])
  await prisma.$transaction(
    async (tx) => {
      // Delete existing product collections
      await tx.productCollection.deleteMany({ where: { productId: id } })

    // Delete existing price tiers
    await tx.priceTier.deleteMany({ where: { productId: id } })

    // Guard the previous base price and inspect all options before locale filtering.
    const updated = await tx.product.update({
      where: { id, price: currentProduct.price },
      select: { variants: { take: 2, select: { id: true, price: true } } },
      data: {
        ...productData,
        source: productSource === undefined && costPriceText === undefined ? undefined : {
          upsert: { create: sourceData, update: sourceData },
        },
        slug: normalizedSlug,
        category: categoryId ? { connect: { id: categoryId } } : { disconnect: true },
        content: validatedContent ?? undefined,
        specifications: validatedSpecs ?? undefined,
        usageScenes: validatedUsageScenes ?? [],
        // SEO Fields
        metaTitle: metaTitle ?? null,
        metaDescription: metaDescription ?? null,
        metaKeywords: metaKeywords ?? null,
        ogTitle: ogTitle ?? null,
        ogDescription: ogDescription ?? null,
        ogImage: ogImage ?? null,
      },
    })
    const linkedVariant = getLinkedVariantPriceChange(updated.variants, Number(currentProduct.price), productData.price)
    if (linkedVariant) {
      await tx.productVariant.update({
        where: { id: linkedVariant.id, productId: id, price: currentProduct.price },
        data: { price: linkedVariant.price },
      })
    }
    if (formData.has('images')) await syncProductImages(tx, id, images ?? [])

    // Create new price tiers
    if (priceTiers && priceTiers.length > 0) {
      await tx.priceTier.createMany({
        data: priceTiers.map((tier, index) => ({
          productId: id,
          minQuantity: tier.minQuantity,
          maxQuantity: tier.maxQuantity,
          price: tier.price,
          sortOrder: index,
        })),
      })
    }

    // Create new product collections
    if (collectionIds.length) {
      await tx.productCollection.createMany({
        data: collectionIds.map((collectionId, index) => ({
          productId: id,
          collectionId,
          sortOrder: index,
        })),
      })
    }

    const retainedAttributes: string[] = []
    if (Object.keys(attributeValues).length > 0) {
      const attributes = await tx.attribute.findMany({
        where: { id: { in: Object.keys(attributeValues) } },
      })

      for (const attr of attributes) {
        const value = attributeValues[attr.id]
        if (value === undefined || value === null || value === '') continue

        const data: Prisma.ProductAttributeValueUncheckedCreateInput = {
          productId: id,
          attributeId: attr.id,
          textValue: null,
          optionId: null,
          optionIds: [],
          boolValue: null,
        }

        switch (attr.type) {
          case 'TEXT':
          case 'TEXTAREA':
            data.textValue = String(value)
            break
          case 'SELECT':
            if (typeof value !== 'string') throw new Error('Invalid attribute option')
            data.optionId = value
            break
          case 'MULTISELECT':
            data.optionIds = Array.isArray(value) ? value : []
            break
          case 'BOOLEAN':
            data.boolValue = Boolean(value)
            break
        }

        await tx.productAttributeValue.upsert({
          where: { productId_attributeId: { productId: id, attributeId: attr.id } }, create: data, update: data,
        })
        retainedAttributes.push(attr.id)
      }
    }
    if (formData.has('attributeValues')) {
      await tx.productAttributeValue.deleteMany({ where: { productId: id, attributeId: { notIn: retainedAttributes } } })
    }

    if (currentProduct.slug !== normalizedSlug) {
      await saveLegacyProductSlug(tx, {
        productId: id,
        previousSlug: currentProduct.slug,
      })
    }
  },
  {
    timeout: 30000, // 30 seconds timeout for complex product updates
  }
  )

  after(() => updateProductEmbedding(id))
  await refreshFrench()
  scheduleIndexNowUrls(
    collectProductIndexNowUrls(
      { slug: currentProduct.slug, isPublic: currentProduct.isActive },
      { slug: normalizedSlug, isPublic: productData.isActive }
    )
  )

  revalidatePath('/admin/products')
  invalidateHomeCache('products')
  revalidateStorefrontPath('/products')
  revalidateStorefrontPath(`/products/${currentProduct.slug}`)
  revalidateStorefrontPath(`/products/${normalizedSlug}`)
  redirect('/admin/products')
}

// Archive product (soft delete - marks as inactive)
export async function archiveProduct(id: string) {
  await requireAdmin()

  const product = await prisma.product.findUnique({
    where: { id },
    select: { slug: true, isActive: true },
  })

  if (!product) {
    throw new Error('Product not found')
  }

  const refreshFrench = await watchFrenchPublication('product', [id])
  await prisma.product.update({
    where: { id },
    data: { isActive: false },
  })

  await refreshFrench()
  scheduleIndexNowUrls(
    collectProductIndexNowUrls(
      { slug: product.slug, isPublic: product.isActive },
      { slug: product.slug, isPublic: false }
    )
  )

  revalidatePath('/admin/products')
  invalidateHomeCache('products')
  revalidateStorefrontPath('/products')
}

// Permanently delete product (hard delete)
// Only works for products without order history
export async function deleteProduct(id: string) {
  await requireAdmin()

  const product = await prisma.product.findUnique({
    where: { id },
    select: { slug: true, isActive: true },
  })

  if (!product) {
    throw new Error('Product not found')
  }

  // Check if product has any order items
  const orderItemCount = await prisma.orderItem.count({
    where: { productId: id },
  })

  if (orderItemCount > 0) {
    throw new Error(
      `Cannot delete product: it has ${orderItemCount} order(s) associated. Use archive instead.`
    )
  }

  // Delete related records first (in order of dependencies)
  const refreshFrench = await watchFrenchPublication('product', [id])
  await prisma.$transaction(async (tx) => {
    // Delete price tiers
    await tx.priceTier.deleteMany({ where: { productId: id } })
    // Delete cart items
    await tx.cartItem.deleteMany({ where: { productId: id } })
    // Delete images
    await tx.productImage.deleteMany({ where: { productId: id } })
    // Delete attribute values
    await tx.productAttributeValue.deleteMany({ where: { productId: id } })
    // Delete collection associations
    await tx.productCollection.deleteMany({ where: { productId: id } })
    // Finally delete the product
    await tx.product.delete({ where: { id } })
  })

  await refreshFrench()
  scheduleIndexNowUrls(
    collectProductIndexNowUrls(
      { slug: product.slug, isPublic: product.isActive },
      null
    )
  )

  revalidatePath('/admin/products')
  invalidateHomeCache('products')
  revalidateStorefrontPath('/products')
}

// Update product sort order (for drag-and-drop reordering)
export async function updateProductsOrder(productIds: string[]) {
  await requireAdmin()

  // Update sort order for each product based on array position
  await prisma.$transaction(
    productIds.map((id, index) =>
      prisma.product.update({
        where: { id },
        data: { sortOrder: index },
      })
    )
  )

  revalidatePath('/admin/products')
  invalidateHomeCache('products')
  revalidateStorefrontPath('/products')
}

// Update single product sort order
export async function updateProductSortOrder(productId: string, sortOrder: number) {
  await requireAdmin()

  await prisma.product.update({
    where: { id: productId },
    data: { sortOrder },
  })

  revalidatePath('/admin/products')
  invalidateHomeCache('products')
  revalidateStorefrontPath('/products')
}

// Get featured products
export async function getFeaturedProducts(limit = 8, locale: AppLocale = 'en') {
  const productsRaw = await prisma.product.findMany({
    omit: { cost: true },
    where: { isActive: true, isFeatured: true, ...visibilityFilter(locale) },
    include: {
      translations: productTranslation,
      images: { orderBy: { sortOrder: 'asc' }, take: 1, include: { translations: imageTranslation } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  // Convert Decimal to number for client component serialization
  return productsRaw.map((p) => ({
    ...storefrontProduct(p, locale),
    availableLocales: catalogLocalesFromTranslations(p.translations),
    images: p.images.map(image => localizeProductImage(image, locale)),
    price: Number(p.price),
    comparePrice: p.comparePrice ? Number(p.comparePrice) : null,
    weight: p.weight ? Number(p.weight) : null,
  }))
}

async function updateProductEmbedding(productId: string) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { category: true },
    })

    if (!product) return

    const embedding = await generateEmbedding(
      buildProductEmbeddingText({
        name: product.name,
        description: product.description,
        categoryName: product.category?.name,
        usageScenes: product.usageScenes,
        specifications: product.specifications,
      })
    )

    if (!embedding) return

    await prisma.$executeRawUnsafe(
      'UPDATE products SET embedding = $1::vector WHERE id = $2',
      `[${embedding.join(',')}]`,
      productId
    )
  } catch (error) {
    console.error('Failed to update product embedding:', error)
  }
}
