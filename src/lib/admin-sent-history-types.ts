import type { AdminEmailHistoryItem } from './admin-email-store'
import type { OutputData } from '@editorjs/editorjs'
import { z } from 'zod'

export const sentHistorySourceFilterSchema = z.enum(['all', 'manual', 'reply', 'synced'])
export type AdminSentHistorySourceFilter = z.infer<typeof sentHistorySourceFilterSchema>

interface SentHistoryFields {
  id: string
  sentAt: string
  sender: string
  to: string[]
  cc: string[]
  subject: string
  previewText: string
  attachmentCount: number
}

export type AdminSentHistoryItem = SentHistoryFields & (
  | { source: 'manual'; manual: AdminEmailHistoryItem }
  | { source: 'reply' | 'synced'; threadKey: string }
)

export interface AdminSentHistoryPage {
  items: AdminSentHistoryItem[]
  page: number
  pageSize: number
  total: number
}

const attachment = z.object({
  id: z.string(), filename: z.string(), mimetype: z.string(), size: z.number().nonnegative(), canDownload: z.boolean(),
})
const editorContent = z.custom<OutputData>((value: unknown) =>
  !!value && typeof value === 'object' && 'blocks' in value && Array.isArray(value.blocks))
// Only the download route needs the storage keys and checksums.
export const manualSentMessageSchema: z.ZodType<AdminEmailHistoryItem> = z.object({
  id: z.string(), sender: z.string(), recipients: z.array(z.string()), cc: z.array(z.string()).default([]), subject: z.string(),
  messageMode: z.enum(['html', 'editorjs']), editorContent: editorContent.optional(),
  previewText: z.string(), htmlBody: z.string().optional(), textBody: z.string(), attachments: z.array(attachment),
  sentBy: z.string(), requestId: z.string().optional(), createdAt: z.string(),
})
const fields = {
  id: z.string(), sentAt: z.string(), sender: z.string(), to: z.array(z.string()), cc: z.array(z.string()),
  subject: z.string(), previewText: z.string(), attachmentCount: z.number().int().nonnegative(),
}
export const adminSentHistoryPageSchema: z.ZodType<AdminSentHistoryPage> = z.object({
  items: z.array(z.discriminatedUnion('source', [
    z.object({ ...fields, source: z.literal('manual'), manual: manualSentMessageSchema }),
    z.object({ ...fields, source: z.enum(['reply', 'synced']), threadKey: z.string() }),
  ])),
  page: z.number().int().positive(), pageSize: z.number().int().positive(), total: z.number().int().nonnegative(),
})
