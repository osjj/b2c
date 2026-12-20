import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { invalidateHomeCache } from '@/lib/home-cache'
import { generateUniqueProductSlug } from '@/lib/product-slug.server'
import {
  collectProductIndexNowUrls,
  scheduleIndexNowUrls,
} from '@/lib/indexnow-auto'
import { z } from 'zod'

// API Key for batch operations (set in environment variables)
const BATCH_API_KEY = process.env.BATCH_API_KEY

const productSchema = z.object({
  name: z.string().min(1),
  slug: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  content: z.any().optional().nullable(),
  specifications: z.array(z.object({
    name: z.string(),
    value: z.string(),
  })).optional().nullable(),
  price: z.number().min(0),
  comparePrice: z.number().optional().nullable(),
  cost: z.number().optional().nullable(),
  sku: z.string().optional().nullable(),
  stock: z.number().int().min(0).default(0),
  categoryId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z.array(z.string()).optional(),
})

const batchSchema = z.object({
  products: z.array(productSchema).min(1).max(100),
})

export async function POST(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key')
    if (!BATCH_API_KEY || apiKey !== BATCH_API_KEY) {
      return NextResponse.json(
        { error: 'Unauthorized. Invalid API key.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const result = batchSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten() },
        { status: 400 }
      )
    }

    const { products } = result.data
    const results: { success: boolean; slug: string; id?: string; error?: string }[] = []
    const indexNowUrls: string[] = []

    for (const productData of products) {
      try {
        const { images, ...data } = productData
        const normalizedSlug = await generateUniqueProductSlug(prisma, {
          name: data.name,
          preferredSlug: data.slug,
        })

        // Check SKU uniqueness if provided
        if (data.sku) {
          const existingSku = await prisma.product.findUnique({
            where: { sku: data.sku },
          })
          if (existingSku) {
            results.push({
              success: false,
              slug: data.slug || data.name,
              error: 'SKU already exists',
            })
            continue
          }
        }

        const product = await prisma.product.create({
          data: {
            name: data.name,
            slug: normalizedSlug,
            description: data.description,
            content: data.content,
            specifications: data.specifications || undefined,
            price: data.price,
            comparePrice: data.comparePrice,
            cost: data.cost,
            sku: data.sku,
            stock: data.stock,
            categoryId: data.categoryId || undefined,
            isActive: data.isActive,
            isFeatured: data.isFeatured,
            images: images?.length
              ? {
                  create: images.map((url, index) => ({
                    url,
                    sortOrder: index,
                  })),
                }
              : undefined,
          },
        })

        results.push({ success: true, slug: product.slug, id: product.id })
        indexNowUrls.push(
          ...collectProductIndexNowUrls(null, {
            slug: product.slug,
            isPublic: data.isActive,
          })
        )
      } catch (error) {
        results.push({
          success: false,
          slug: productData.slug || productData.name,
          error: error instanceof Error ? error.message : 'Unknown error',
        })
      }
    }

    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    if (successCount > 0) {
      revalidateStorefrontPath('/products')
      invalidateHomeCache('products')
    }
    scheduleIndexNowUrls(indexNowUrls)

    return NextResponse.json({
      message: `Batch complete: ${successCount} created, ${failCount} failed`,
      results,
    })
  } catch (error) {
    console.error('Batch create error:', error)
    return NextResponse.json(
      { error: 'Batch create failed' },
      { status: 500 }
    )
  }
}
