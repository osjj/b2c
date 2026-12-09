import { z } from 'zod'
import { currencySchema, decimalStringSchema, quotationProductStatusSchema } from './schemas'
import { commonProductDefaultsSchema } from './simple-input'

export const commonProductDetailsSchema = commonProductDefaultsSchema.extend({
  id: z.string().cuid(),
  internalNumber: z.string(),
  nameEn: z.string().nullable(),
  nameZh: z.string().nullable(),
  model: z.string().nullable(),
  sku: z.string().nullable(),
  status: quotationProductStatusSchema,
  category: z.string(),
  unit: z.string(),
  moq: decimalStringSchema.nullable(),
  specifications: z.string(),
  standards: z.string(),
  certificates: z.string(),
  description: z.string(),
  packaging: z.string(),
  unitCost: decimalStringSchema.nullable(),
  internalNotes: z.string().nullable(),
  productSource: z.string().nullable(),
  costPriceText: z.string().nullable(),
  sources: z.array(z.object({
    sourceType: z.string(),
    supplierName: z.string().nullable(),
    sourceUrl: z.string().nullable(),
    notes: z.string().nullable(),
    createdAt: z.string().datetime(),
  })),
  costRecords: z.array(z.object({
    amount: decimalStringSchema,
    currency: currencySchema,
    exchangeRate: decimalStringSchema.nullable(),
    effectiveAt: z.string().datetime(),
    notes: z.string().nullable(),
  })),
})

export type CommonProductDetails = z.infer<typeof commonProductDetailsSchema>
