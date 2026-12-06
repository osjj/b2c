import { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { toAdminEmailHistoryItem } from './admin-email-store'
import {
  manualSentMessageSchema,
  type AdminSentHistoryItem,
  type AdminSentHistoryPage,
  type AdminSentHistorySourceFilter,
} from './admin-sent-history-types'
import { getMailboxConfig } from './mailbox/config'
import { mailboxAddressSchema } from './mailbox/types'

interface SentHistoryQuery {
  page?: number
  pageSize?: number
  query?: string
  source?: AdminSentHistorySourceFilter
}

type RecordKey = { id: string; origin: 'manual' | 'mailbox' }

export async function getAdminSentHistory({ page = 1, pageSize = 20, query = '', source = 'all' }: SentHistoryQuery = {}): Promise<AdminSentHistoryPage> {
  const account = getMailboxConfig().account
  const size = Number.isFinite(pageSize) ? Math.min(100, Math.max(1, Math.floor(pageSize))) : 20
  const requestedPage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1
  const search = query.trim()
  const includeManual = source === 'all' || source === 'manual'
  const includeMailbox = Boolean(account) && (source === 'all' || source === 'reply' || source === 'synced')
  if (!includeManual && !includeMailbox) return { items: [], page: 1, pageSize: size, total: 0 }

  const pattern = '%' + search.replace(/[\\%_]/g, '\\$&') + '%'
  const manualFilter = search ? Prisma.sql`WHERE (
    m.subject ILIKE ${pattern}
    OR EXISTS (
      SELECT 1 FROM admin_email_recipient_logs r
      WHERE r.message_id = m.id AND r.recipient_normalized ILIKE ${pattern}
    )
  )` : Prisma.empty
  const mailboxSearchFilter = search ? Prisma.sql`AND (
    m."subject" ILIKE ${pattern}
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements(m."to" || m."cc") recipient
      WHERE COALESCE(recipient->>'address', '') ILIKE ${pattern}
    )
  )` : Prisma.empty
  const replyExists = Prisma.sql`EXISTS (
    SELECT 1 FROM admin_mailbox_send_attempts a
    WHERE a.account = m.account AND a.status = 'SENT' AND a."outboundMessageId" = m.id
  )`
  const mailboxSourceFilter = source === 'reply'
    ? Prisma.sql`AND ${replyExists}`
    : source === 'synced'
      ? Prisma.sql`AND NOT ${replyExists}`
      : Prisma.empty
  const manualSelect = Prisma.sql`
    SELECT m.id, m.created_at AS sent_at, 'manual' AS origin
    FROM admin_email_messages m ${manualFilter}
  `
  const mailboxSelect = Prisma.sql`
    SELECT m.id, m."sentAt" AS sent_at, 'mailbox' AS origin FROM admin_mailbox_messages m
    WHERE m.account = ${account} AND m.direction = 'OUTBOUND' ${mailboxSourceFilter} ${mailboxSearchFilter}
  `
  const candidates = includeManual && includeMailbox
    ? Prisma.sql`${manualSelect} UNION ALL ${mailboxSelect}`
    : includeManual
      ? manualSelect
      : mailboxSelect

  // Count and page both message sources first. Fetch full independent-message
  // details only for that page, within the same snapshot as the filters.
  return prisma.$transaction(async tx => {
    const [count] = await tx.$queryRaw<{ total: bigint }[]>(Prisma.sql`SELECT COUNT(*) AS total FROM (${candidates}) matched`)
    const total = Number(count.total)
    const currentPage = Math.min(requestedPage, Math.max(1, Math.ceil(total / size)))
    if (!total) return { items: [], page: currentPage, pageSize: size, total }

    const keys = await tx.$queryRaw<RecordKey[]>(Prisma.sql`
      SELECT id, origin FROM (${candidates}) matched
      ORDER BY sent_at DESC, origin ASC, id ASC LIMIT ${size} OFFSET ${(currentPage - 1) * size}`)
    const manualIds = keys.filter(key => key.origin === 'manual').map(key => key.id)
    const mailboxIds = keys.filter(key => key.origin === 'mailbox').map(key => key.id)
    const manualRows = manualIds.length ? await tx.adminEmailMessage.findMany({
      where: { id: { in: manualIds } },
      include: { recipients: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] }, attachments: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] } },
    }) : []
    const mailboxRows = mailboxIds.length && account ? await tx.adminMailboxMessage.findMany({
      where: { account, direction: 'OUTBOUND', id: { in: mailboxIds } },
      select: { id: true, sentAt: true, fromAddress: true, to: true, cc: true, subject: true, preview: true, attachments: true, threadKey: true },
    }) : []
    const replyAttempts = mailboxIds.length && account ? await tx.adminMailboxSendAttempt.findMany({
      where: { account, status: 'SENT', outboundMessageId: { in: mailboxIds } }, select: { outboundMessageId: true },
    }) : []
    const replyIds = new Set(replyAttempts.map(row => row.outboundMessageId))
    const itemsByKey = new Map<string, AdminSentHistoryItem>()
    for (const row of manualRows) {
      const manual = manualSentMessageSchema.parse(toAdminEmailHistoryItem(row))
      itemsByKey.set('manual:' + row.id, {
        source: 'manual', id: row.id, sentAt: manual.createdAt, sender: manual.sender, to: manual.recipients, cc: manual.cc,
        subject: manual.subject, previewText: manual.previewText, attachmentCount: manual.attachments.length, manual,
      })
    }
    for (const row of mailboxRows) {
      itemsByKey.set('mailbox:' + row.id, {
        source: replyIds.has(row.id) ? 'reply' : 'synced', id: row.id, threadKey: row.threadKey,
        sentAt: row.sentAt.toISOString(), sender: row.fromAddress, to: addresses(row.to), cc: addresses(row.cc),
        subject: row.subject, previewText: row.preview, attachmentCount: Array.isArray(row.attachments) ? row.attachments.length : 0,
      })
    }
    const items = keys.map(key => {
      const item = itemsByKey.get(key.origin + ':' + key.id)
      if (!item) throw new Error('Could not load a matching sent message.')
      return item
    })
    return { items, page: currentPage, pageSize: size, total }
  }, { isolationLevel: 'RepeatableRead' })
}

function addresses(value: Prisma.JsonValue) {
  return mailboxAddressSchema.array().parse(value).map(recipient => recipient.address)
}
