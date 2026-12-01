import { createHash } from 'node:crypto'
import { Prisma, type AdminMailboxMessage } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getMailboxConfig, type MailboxConfig } from './config'
import { MailboxError } from './errors'
import { isOutboundMailboxMessage, type ParsedMailboxMessage } from './mime'
import { mailboxAddressSchema, mailboxAttachmentSchema, type MailboxMessage, type MailboxStatus, type MailboxThread } from './types'

export const mailboxMessageSelect = {
  id: true, account: true, direction: true, messageId: true, dedupeKey: true, threadKey: true,
  fromAddress: true, fromName: true, replyTo: true, to: true, cc: true, subject: true, textBody: true,
  sentAt: true, references: true, inReplyTo: true, attachments: true,
} satisfies Prisma.AdminMailboxMessageSelect

type DtoRow = Pick<AdminMailboxMessage, 'id' | 'threadKey' | 'direction' | 'messageId' | 'fromAddress' | 'fromName' | 'replyTo' | 'to' | 'cc' | 'subject' | 'textBody' | 'sentAt' | 'attachments'>
export function mailboxMessageToDto(row: DtoRow): MailboxMessage {
  return {
    id: row.id, threadKey: row.threadKey, direction: row.direction, messageId: row.messageId,
    from: { address: row.fromAddress, ...(row.fromName ? { name: row.fromName } : {}) },
    replyTo: mailboxAddressSchema.array().parse(row.replyTo), to: mailboxAddressSchema.array().parse(row.to),
    cc: mailboxAddressSchema.array().parse(row.cc), subject: row.subject, textBody: row.textBody,
    sentAt: row.sentAt.toISOString(), attachments: mailboxAttachmentSchema.array().parse(row.attachments),
  }
}

export async function getMailboxParent(account: string, id: string) {
  return prisma.adminMailboxMessage.findFirst({ where: { account, id }, select: { ...mailboxMessageSelect, rawMime: true } })
}

export function resolveMailboxThreadKey(account: string, parsed: Pick<ParsedMailboxMessage, 'messageId' | 'references' | 'inReplyTo' | 'dedupeKey'>, related: { threadKey: string }[]) {
  return related[0]?.threadKey || createHash('sha256').update(`${account}\0${parsed.references[0] || parsed.inReplyTo[0] || parsed.messageId || parsed.dedupeKey}`).digest('hex')
}

export async function persistMailboxMessage(account: string, parsed: ParsedMailboxMessage, ownAddresses: string[], syncLease?: { lockToken: string; scanGeneration: number }) {
  try {
    return await prisma.$transaction(async tx => {
      const duplicate = await tx.adminMailboxMessage.findUnique({ where: { account_dedupeKey: { account, dedupeKey: parsed.dedupeKey } }, select: { id: true } })
      if (duplicate) return { imported: false, id: duplicate.id }
      const ids = [...new Set([parsed.messageId, ...parsed.references, ...parsed.inReplyTo].filter((id): id is string => Boolean(id)))]
      const related = ids.length ? await tx.adminMailboxMessage.findMany({
        where: { account, OR: [{ messageId: { in: ids } }, { references: { hasSome: ids } }, { inReplyTo: { hasSome: ids } }] },
        select: { threadKey: true }, orderBy: { createdAt: 'asc' },
      }) : []
      const threadKey = resolveMailboxThreadKey(account, parsed, related)
      const merging = [...new Set(related.map(row => row.threadKey))].filter(key => key !== threadKey)
      if (merging.length) await tx.adminMailboxMessage.updateMany({ where: { account, threadKey: { in: merging } }, data: { threadKey } })
      const outgoing = isOutboundMailboxMessage(parsed, ownAddresses)
      const message = await tx.adminMailboxMessage.create({ data: {
        account, direction: outgoing ? 'OUTBOUND' : 'INBOUND', unread: !outgoing,
        messageId: parsed.messageId, dedupeKey: parsed.dedupeKey, threadKey,
        fromAddress: parsed.from.address, fromName: parsed.from.name,
        replyTo: parsed.replyTo, to: parsed.to, cc: parsed.cc,
        subject: parsed.subject, textBody: parsed.textBody, preview: parsed.textBody.replace(/\s+/g, ' ').slice(0, 200),
        sentAt: parsed.sentAt, references: parsed.references, inReplyTo: parsed.inReplyTo,
        attachments: parsed.attachments, rawMime: new Uint8Array(parsed.rawMime),
      }, select: { id: true } })
      if (syncLease) {
        const counted = await tx.adminMailboxSyncState.updateMany({
          where: { account, lockToken: syncLease.lockToken, scanGeneration: syncLease.scanGeneration, leaseUntil: { gt: new Date() } },
          data: { generationImported: { increment: 1 } },
        })
        if (counted.count !== 1) throw new MailboxError('SYNC_LEASE_LOST', 'The mailbox sync lease expired. Retry to resume safely.', 409)
      }
      return { imported: true, id: message.id }
    }, { maxWait: 10_000, timeout: 20_000 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return { imported: false, id: null }
    throw error
  }
}

export async function getMailboxStatus(config: MailboxConfig): Promise<MailboxStatus> {
  const [state, cursor] = config.account && config.configured ? await Promise.all([
    prisma.adminMailboxSyncState.findUnique({ where: { account: config.account }, select: { lastSyncedAt: true } }),
    prisma.adminMailboxCursor.findFirst({ where: { account: config.account }, orderBy: { since: 'asc' }, select: { since: true } }),
  ]) : [null, null]
  return {
    configured: config.configured, smtpConfigured: config.smtpConfigured, account: config.account, aliases: config.aliases,
    ownAddresses: config.ownAddresses, defaultSender: config.defaultSender, lastSyncedAt: state?.lastSyncedAt?.toISOString() || null,
    syncSince: (cursor?.since || config.since).toISOString().slice(0, 10),
  }
}

export async function listMailboxThreads(page: number, search: string, unreadOnly = false) {
  const config = getMailboxConfig()
  const status = await getMailboxStatus(config)
  if (!config.account || !config.configured) return { threads: [], page: 1, totalPages: 1, total: 0, unreadTotal: 0, status }
  // Parameters stay bound; LIKE metacharacters are escaped for literal search.
  const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
  const searchClause = search ? Prisma.sql`AND (
    "subject" ILIKE ${pattern}
    OR "fromAddress" ILIKE ${pattern}
    OR COALESCE("fromName", '') ILIKE ${pattern}
    OR "preview" ILIKE ${pattern}
    OR "textBody" ILIKE ${pattern}
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements("to" || "cc") recipient
      WHERE COALESCE(recipient->>'address', '') ILIKE ${pattern}
         OR COALESCE(recipient->>'name', '') ILIKE ${pattern}
    )
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements("attachments") attachment
      WHERE COALESCE(attachment->>'filename', '') ILIKE ${pattern}
    )
  )` : Prisma.empty
  const unreadKeys = Prisma.sql`SELECT DISTINCT "threadKey" FROM "admin_mailbox_messages" WHERE "account" = ${config.account} AND "unread"`
  const unreadClause = unreadOnly ? Prisma.sql`AND "threadKey" IN (${unreadKeys})` : Prisma.empty
  const matched = Prisma.sql`SELECT DISTINCT "threadKey" FROM "admin_mailbox_messages" WHERE "account" = ${config.account} ${searchClause} ${unreadClause}`
  // Counts, flags and the clamped page all describe one mailbox snapshot.
  return prisma.$transaction(async (tx) => {
    const [counts] = await tx.$queryRaw<{ total: bigint; unreadTotal: bigint }[]>(Prisma.sql`
      SELECT (SELECT COUNT(*) FROM (${matched}) matched) AS total,
             (SELECT COUNT(*) FROM (${unreadKeys}) unread) AS "unreadTotal"`)
    const total = Number(counts.total)
    const totalPages = Math.max(1, Math.ceil(total / 25))
    const currentPage = Math.min(page, totalPages)
    const rows = await tx.$queryRaw<{
      threadKey: string; subject: string; preview: string; latestAt: Date; messageCount: bigint;
      participants: string[]; unread: boolean; hasInbound: boolean;
      latestDirection: 'INBOUND' | 'OUTBOUND'; hasAttachments: boolean;
    }[]>(Prisma.sql`
      WITH matched AS (${matched}), grouped AS (
        SELECT m."threadKey", MAX(m."sentAt") AS "latestAt", COUNT(*) AS "messageCount", ARRAY_AGG(DISTINCT m."fromAddress") AS participants,
               BOOL_OR(m."unread") AS unread, BOOL_OR(m."direction" = 'INBOUND') AS "hasInbound",
               BOOL_OR(jsonb_array_length(m."attachments") > 0) AS "hasAttachments"
        FROM "admin_mailbox_messages" m JOIN matched ON matched."threadKey" = m."threadKey"
        WHERE m."account" = ${config.account} GROUP BY m."threadKey"
        ORDER BY MAX(m."sentAt") DESC, m."threadKey" ASC LIMIT 25 OFFSET ${(currentPage - 1) * 25}
      )
      SELECT g.*, latest."subject", latest."preview", latest."direction" AS "latestDirection" FROM grouped g
      CROSS JOIN LATERAL (
        SELECT "subject", "preview", "direction" FROM "admin_mailbox_messages"
        WHERE "account" = ${config.account} AND "threadKey" = g."threadKey"
        ORDER BY "sentAt" DESC, "id" DESC LIMIT 1
      ) latest ORDER BY g."latestAt" DESC, g."threadKey" ASC
    `)
    const threads: MailboxThread[] = rows.map(row => ({ ...row, latestAt: row.latestAt.toISOString(), messageCount: Number(row.messageCount) }))
    return { threads, page: currentPage, totalPages, total, unreadTotal: Number(counts.unreadTotal), status }
  }, { isolationLevel: 'RepeatableRead' })
}

export async function getMailboxThread(threadKey: string, targetId: string | null = null) {
  const config = getMailboxConfig()
  if (!config.account) throw new MailboxError('MAILBOX_NOT_CONFIGURED', 'Configure the QQ mailbox connection first.', 503)
  const where = { account: config.account, threadKey }
  const { rows, summary } = await prisma.$transaction(async tx => {
    const rows = await tx.adminMailboxMessage.findMany({ where, select: mailboxMessageSelect, orderBy: [{ sentAt: 'desc' }, { id: 'desc' }], take: 100 })
    if (!rows.length) throw new MailboxError('NOT_FOUND', 'Conversation not found.', 404)
    if (targetId && !rows.some(message => message.id === targetId)) {
      // Older records linked from sent history can fall outside the latest 100.
      const target = await tx.adminMailboxMessage.findFirst({ where: { ...where, id: targetId }, select: mailboxMessageSelect })
      if (!target) throw new MailboxError('NOT_FOUND', '所选邮件已不在这段会话中，请返回发送记录后重试。', 404)
      rows.push(target)
    }
    const [summary] = await tx.$queryRaw<{ total: bigint; unread: boolean; hasInbound: boolean; readThrough: string }[]>(Prisma.sql`
      SELECT COUNT(*) AS total, BOOL_OR("unread") AS unread, BOOL_OR("direction" = 'INBOUND') AS "hasInbound",
             pg_current_snapshot()::text AS "readThrough"
      FROM "admin_mailbox_messages" WHERE "account" = ${config.account} AND "threadKey" = ${threadKey}`)
    return { rows, summary }
  }, { isolationLevel: 'RepeatableRead' })
  const total = Number(summary.total)
  return { messages: rows.reverse().map(mailboxMessageToDto), ownAddresses: config.ownAddresses, defaultSender: config.defaultSender,
    truncated: total > rows.length, total, unread: summary.unread, hasInbound: summary.hasInbound, readThrough: summary.readThrough }
}

export async function markMailboxThread(threadKey: string, isRead: boolean, readThrough?: string) {
  const { account } = getMailboxConfig()
  if (!account) throw new MailboxError('MAILBOX_NOT_CONFIGURED', 'Configure the QQ mailbox connection first.', 503)
  // For auto-read, only touch row versions visible when the reader loaded.
  // Convert the 32-bit row xid into its full transaction id, including its epoch.
  // Frozen/bootstrap rows predate the snapshot. Sync backfills may have old sentAt.
  const visible = readThrough ? Prisma.sql`AND (xmin::text::bigint < 3 OR pg_visible_in_snapshot(
    (pg_current_xact_id()::text::numeric - age(xmin))::text::xid8, ${readThrough}::pg_snapshot
  ))` : Prisma.empty
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw(Prisma.sql`UPDATE "admin_mailbox_messages" SET "unread" = ${!isRead}
      WHERE "account" = ${account} AND "threadKey" = ${threadKey} AND "direction" = 'INBOUND'
            AND "unread" <> ${!isRead} ${visible}`)
    const [state] = await tx.$queryRaw<{ total: bigint; unread: boolean; hasInbound: boolean }[]>(Prisma.sql`
      SELECT COUNT(*) AS total, BOOL_OR("unread") AS unread, BOOL_OR("direction" = 'INBOUND') AS "hasInbound"
      FROM "admin_mailbox_messages" WHERE "account" = ${account} AND "threadKey" = ${threadKey}`)
    if (!state.total) throw new MailboxError('NOT_FOUND', 'Conversation not found.', 404)
    if (!isRead && !state.hasInbound) throw new MailboxError('NO_INBOUND_MESSAGES', 'Only incoming conversations can be marked unread.', 422)
    return { unread: state.unread }
  })
}

export async function markAllMailboxThreadsRead() {
  const { account } = getMailboxConfig()
  if (!account) throw new MailboxError('MAILBOX_NOT_CONFIGURED', 'Configure the QQ mailbox connection first.', 503)
  const result = await prisma.adminMailboxMessage.updateMany({
    where: { account, direction: 'INBOUND', unread: true },
    data: { unread: false },
  })
  return { unread: false, updatedCount: result.count }
}
