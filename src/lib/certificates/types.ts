import { z } from 'zod'

export const MAX_FILE_BYTES = 12 * 1024 * 1024
export const MAX_NEW_BYTES = 24 * 1024 * 1024
export const MAX_FILES = 10
export const MAX_PRODUCTS = 200
export const MAX_QUERY = 120

export class CertificateError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/)
const version = z.number().int().positive().max(2147483646)
const kind = z.enum(['product', 'common'])
const target = z.object({ kind, id })
const product = target.extend({ name: z.string(), code: z.string() })
const file = z.object({
  id: z.string().uuid(),
  filename: z.string(),
  contentType: z.enum(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z.number().int().positive(),
})
const fields = z.object({
  name: z.string().trim().min(1).max(180),
  standard: z.string().trim().max(180),
  number: z.string().trim().max(120),
  model: z.string().trim().max(240),
  notes: z.string().trim().max(3000),
  expiresAt: z.string().date().refine(value => !value.startsWith('0000')).nullable(),
})
const certificate = fields.extend({
  id, version, archived: z.boolean(), files: z.array(file), products: z.array(product),
})
export const saveSchema = fields.extend({
  id: id.optional(), version: version.optional(),
  keepFileIds: z.array(file.shape.id).max(MAX_FILES),
  products: z.array(target).max(MAX_PRODUCTS),
}).strict().refine(input => Boolean(input.id) === Boolean(input.version)
  && (input.id || !input.keepFileIds.length)
  && new Set(input.keepFileIds).size === input.keepFileIds.length
  && new Set(input.products.map(p => p.kind + ':' + p.id)).size === input.products.length)

const pagination = { q: z.string().trim().max(MAX_QUERY).optional(), page: z.number().int().min(1).max(100000).optional() }
const filter = z.enum(['active', 'expiring', 'expired', 'archived'])
const listParams = z.object({ ...pagination, filter: filter.optional(), target: target.optional() })
const productParams = z.object({ ...pagination, kind })
export const commandSchema = z.discriminatedUnion('action', [
  listParams.extend({ action: z.literal('list') }).strict(),
  productParams.extend({ action: z.literal('products') }).strict(),
  z.object({ action: z.literal('archive'), id, version, archived: z.boolean() }).strict(),
  z.object({ action: z.literal('link'), id, version, target, linked: z.boolean() }).strict(),
])
export const listResultSchema = z.object({
  items: z.array(certificate), total: z.number(), pages: z.number(), commonEnabled: z.boolean(),
})
export const productsResultSchema = z.object({ items: z.array(product), pages: z.number() })
export type ProductTarget = z.infer<typeof target>
export type ProductOption = z.infer<typeof product>
export type Certificate = z.infer<typeof certificate>
export type CertificateFile = z.infer<typeof file>
export type CertificateInput = z.infer<typeof saveSchema>
export type CertificateFilter = z.infer<typeof filter>
export type CertificateQuery = z.infer<typeof listParams>
export type ProductQuery = z.infer<typeof productParams>
export type Command = z.infer<typeof commandSchema>
