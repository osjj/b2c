import { isNonDefaultLocale, type Locale } from '@/i18n/routing'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export interface ProductSearchResult {
  id: string
  name: string
  price: number
  sku: string | null
  description: string | null
  usageScenes: string[]
  categoryName: string | null
  image: string | null
  similarity: number
}

export async function searchProductsByEmbedding(
  embedding: number[],
  limit = 20,
  locale: Locale = 'en',
): Promise<ProductSearchResult[]> {
  const vector = `[${embedding.join(',')}]`

  const isLocalized = isNonDefaultLocale(locale)
  const results = await prisma.$queryRaw<Array<{
    id: string
    name: string
    price: string
    sku: string | null
    description: string | null
    usage_scenes: string[] | null
    category_name: string | null
    image: string | null
    similarity: number
  }>>(
    Prisma.sql`
      SELECT
        p.id,
        ${isLocalized ? Prisma.sql`pt.name` : Prisma.sql`p.name`} AS name,
        p.price::text,
        p.sku,
        ${isLocalized ? Prisma.sql`pt.description` : Prisma.sql`p.description`} AS description,
        p."usageScenes" AS usage_scenes,
        ${isLocalized ? Prisma.sql`ct.name` : Prisma.sql`c.name`} AS category_name,
        (
          SELECT url
          FROM product_images
          WHERE "productId" = p.id
          ORDER BY "sortOrder" ASC
          LIMIT 1
        ) AS image,
        1 - (p.embedding <=> ${vector}::vector) AS similarity
      FROM products p
      LEFT JOIN categories c ON c.id = p."categoryId"
      ${isLocalized ? Prisma.sql`
        JOIN product_translations pt ON pt.product_id = p.id AND pt.locale = ${locale} AND pt.status = 'PUBLISHED'
        LEFT JOIN category_translations ct ON ct.category_id = c.id AND ct.locale = ${locale} AND ct.status = 'PUBLISHED'
      ` : Prisma.empty}
      WHERE p."isActive" = true
        AND p.embedding IS NOT NULL
      ORDER BY p.embedding <=> ${vector}::vector
      LIMIT ${limit}
    `
  )

  return results.map((result) => ({
    id: result.id,
    name: result.name,
    price: Number(result.price),
    sku: result.sku,
    description: result.description,
    usageScenes: result.usage_scenes ?? [],
    categoryName: result.category_name,
    image: result.image,
    similarity: Number(result.similarity),
  }))
}
