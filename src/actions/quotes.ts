'use server'

import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { isAppLocale, type AppLocale } from '@/i18n/routing'
import { createHash } from 'node:crypto'
import { commerceSelectionSchema } from '@/lib/currency/commerce'
import { readCommerceSnapshot } from '@/lib/currency/snapshot'
import { convertMoneyUnits } from '@/lib/currency/money'
import { commerceProductPreview, resolveCommerceItems, UnavailableItemError } from '@/lib/commerce-catalog'
import { MAX_QUOTE_QUANTITY } from '@/lib/quote-quantity'

const quoteSchema = z.object({
  locale: z.enum(['en', 'fr', 'es']).optional(),
  currency: z.enum(['USD', 'EUR']).optional(),
  submissionId: z.uuid().optional(),
  name: z.string().min(1, 'nameRequired'),
  email: z.string().email('invalidEmail'),
  contact: z.string().optional(),
  companyName: z.string().optional(),
  remark: z.string().optional(),
  expectedPrice: z.number().min(0).optional(),
  fileUrl: z.string().optional(),
  fileName: z.string().optional(),
  items: z.array(z.object({
    productId: z.string(),
    variantId: z.string().optional(),
    name: z.string(),
    sku: z.string().optional(),
    price: z.number(),
    image: z.string().optional(),
    quantity: z.number().int().min(1).max(MAX_QUOTE_QUANTITY),
  })).min(1, 'unavailableItem'),
})

export type QuoteFormState = {
  error?: string
  errors?: Record<string, string[]>
  success?: boolean
  quoteNumber?: string
  receipt?: z.infer<typeof quoteReceiptSchema>
}

// Generate unique quote number
function generateQuoteNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `QT-${timestamp}-${random}`
}

const quoteReceiptSchema = z.object({
  quoteNumber: z.string(), fingerprint: z.string(), exchangeRate: z.string(),
  items: z.array(z.object({
    productId: z.string(), variantId: z.string().optional(), name: z.string(), sku: z.string(),
    price: z.number(), image: z.string(), quantity: z.number(),
    minimumQuantity: z.number().int().positive().optional(), isPair: z.boolean().optional(),
  })),
})

// Rehydrate a saved list from published catalog data when its display language changes.
export async function getVisibleCommerceItems(items: { productId: string; variantId?: string; quantity: number }[], locale: AppLocale) {
  if (!isAppLocale(locale)) return []
  const result = z.array(z.object({
    productId: z.string().min(1), variantId: z.string().optional(), quantity: z.number().int().positive(),
  })).safeParse(items)
  if (!result.success || !result.data.length) return []
  return resolveCommerceItems(result.data, locale, prisma, true, 'quote')
}

// Create quote (no auth required)
export async function createQuote(data: z.infer<typeof quoteSchema>): Promise<QuoteFormState> {
  const result = quoteSchema.safeParse(data)
  if (!result.success) {
    const errors: Record<string, string[]> = {}
    for (const issue of result.error.issues) {
      const field = issue.path[0]
      if (field === 'name' || field === 'email' || field === 'expectedPrice') {
        errors[field] = [field === 'name' ? 'nameRequired' : field === 'email' ? 'invalidEmail' : 'invalidExpectedPrice']
      } else {
        errors.form = [field === 'items' ? 'unavailableItem' : 'invalidRequest']
      }
    }
    return { errors }
  }

  const { name, email, contact, companyName, remark, expectedPrice, fileUrl, fileName, items } = result.data

  const selection = commerceSelectionSchema.parse(result.data)
  const key = result.data.submissionId ? 'quote_list_receipt.' + result.data.submissionId : null
  const fingerprint = createHash('sha256').update(JSON.stringify({
    ...selection, name, email, contact, companyName, remark, expectedPrice, fileUrl, fileName,
    items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
  })).digest('hex')
  async function replay() {
    if (!key) return null
    const record = await prisma.setting.findUnique({ where: { key }, select: { value: true } })
    if (!record) return null
    const receipt = quoteReceiptSchema.parse(record.value)
    return receipt.fingerprint === fingerprint
      ? { success: true, quoteNumber: receipt.quoteNumber, receipt }
      : { error: 'quoteConflict' }
  }
  try {
    const existing = await replay()
    if (existing) return existing
    const snapshot = await readCommerceSnapshot(selection)
    const receipt = await prisma.$transaction(async tx => {
      const catalogItems = await resolveCommerceItems(items, selection.locale, tx, false, 'quote')
      const pricedItems = catalogItems.map(item => ({
        ...item, price: Number(convertMoneyUnits(item.price, snapshot.exchangeRate)) / 100,
      }))
      const quote = await tx.quote.create({
        data: {
          ...snapshot, quoteNumber: generateQuoteNumber(), name, email, contact: contact || '',
          companyName: companyName || null, remark: remark || null, expectedPrice: expectedPrice ?? null,
          fileUrl: fileUrl || null, fileName: fileName || null,
          items: { create: pricedItems.map(item => ({
            productId: item.productId, name: item.name, sku: item.sku || null, price: item.price, image: item.image || null, quantity: item.quantity,
          })) },
        },
      })
      const receipt = { quoteNumber: quote.quoteNumber, fingerprint, exchangeRate: snapshot.exchangeRate, items: pricedItems }
      if (key) await tx.setting.create({ data: { key, value: receipt } })
      return receipt
    })
    return { success: true, quoteNumber: receipt.quoteNumber, receipt }
  } catch (error) {
    if (key && error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      const winner = await replay()
      if (winner) return winner
    }
    return { error: error instanceof UnavailableItemError ? 'unavailableItem' : 'quoteFailed' }
  }
}

// Get quote by ID (admin only)
export async function getQuote(quoteId: string) {
  return prisma.quote.findUnique({
    where: { id: quoteId },
    include: {
      items: {
        include: {
          product: commerceProductPreview,
        },
      },
    },
  })
}

// Get quote by quote number
export async function getQuoteByNumber(quoteNumber: string) {
  return prisma.quote.findUnique({
    where: { quoteNumber },
    include: {
      items: {
        include: {
          product: commerceProductPreview,
        },
      },
    },
  })
}
