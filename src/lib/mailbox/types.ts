import { z } from 'zod'

// Imported records have Prisma CUIDs and replies have locally generated UUIDs.
export const mailboxRecordIdSchema = z.union([z.string().regex(/^[a-z0-9]{20,40}$/), z.uuid()])

// PostgreSQL snapshot format: xmin:xmax:ordered,active,transaction,ids.
export const mailboxReadThroughSchema = z.string().refine(value => {
  if (value.length > 100_000 || !/^\d{1,20}:\d{1,20}:(?:\d{1,20}(?:,\d{1,20})*)?$/.test(value)) return false
  const [low, high, active] = value.split(':')
  const xmin = BigInt(low)
  const xmax = BigInt(high)
  if (xmin < BigInt(1) || xmin > xmax || xmax > BigInt('18446744073709551615')) return false
  let previous = xmin - BigInt(1)
  for (const element of active ? active.split(',') : []) {
    const xid = BigInt(element)
    if (xid <= previous || xid < xmin || xid >= xmax) return false
    previous = xid
  }
  return true
})

export const mailboxAddressSchema = z.object({ address: z.string(), name: z.string().optional() })
export const mailboxAttachmentSchema = z.object({
  index: z.number().int().nonnegative(), filename: z.string(), contentType: z.string(), size: z.number().nonnegative(),
})
export const mailboxMessageSchema = z.object({
  id: z.string(), threadKey: z.string(), direction: z.enum(['INBOUND', 'OUTBOUND']), messageId: z.string().nullable(),
  from: mailboxAddressSchema, replyTo: z.array(mailboxAddressSchema), to: z.array(mailboxAddressSchema),
  cc: z.array(mailboxAddressSchema), subject: z.string(), textBody: z.string(), sentAt: z.string(),
  attachments: z.array(mailboxAttachmentSchema),
})
export const mailboxThreadSchema = z.object({
  threadKey: z.string(), subject: z.string(), preview: z.string(), latestAt: z.string(),
  messageCount: z.number().int(), participants: z.array(z.string()), unread: z.boolean(), hasInbound: z.boolean(),
  latestDirection: z.enum(['INBOUND', 'OUTBOUND']), hasAttachments: z.boolean(),
})
export const mailboxStatusSchema = z.object({
  configured: z.boolean(), smtpConfigured: z.boolean(), account: z.string().nullable(), aliases: z.array(z.string()),
  ownAddresses: z.array(z.string()), defaultSender: z.string(), lastSyncedAt: z.string().nullable(), syncSince: z.string(),
})
export type MailboxAddress = z.infer<typeof mailboxAddressSchema>
export type MailboxAttachment = z.infer<typeof mailboxAttachmentSchema>
export type MailboxMessage = z.infer<typeof mailboxMessageSchema>
export type MailboxThread = z.infer<typeof mailboxThreadSchema>
export type MailboxStatus = z.infer<typeof mailboxStatusSchema>
