import { createHash, randomUUID } from 'node:crypto'
import { ImapFlow } from 'imapflow'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getMailboxConfig, MAX_RAW_MIME_BYTES, parseHistoryDate } from './config'
import { MailboxError } from './errors'
import { isScopedMailboxMessage, parseMailboxHeaders, parseMailboxMime } from './mime'
import { persistMailboxMessage } from './store'
import { MAX_DISCOVERY_IDS, planMailboxDiscovery } from './discovery'
import { probeMailboxReferences } from './sync-discovery'
import { mailboxSyncError } from './sync-errors'
import { createMailboxHeaderReader, MAILBOX_HEADER_BATCH_SIZE, type Header } from './sync-headers'

const SYNC_BUDGETS = {
  interactive: { work: 20_000, connection: 45_000 },
  scheduled: { work: 45_000, connection: 75_000 },
}
const SYNC_LEASE_MS = 90_000
const MAX_RELEVANT_PER_FOLDER = 50
const MAX_HEADERS_PER_PASS = 100

type RangeInput = { start: number; end: number; since: Date; maxRelevant: number; maxScanned: number }
type RangeDependencies = {
  search: (start: number, end: number, since: Date) => Promise<number[]>
  readHeaders: ReturnType<typeof createMailboxHeaderReader>
  relevant: (headers: Buffer) => Promise<boolean>
  consume: (uid: number, header: Header) => Promise<boolean>
  checkpoint: (uid: number, complete: boolean) => Promise<void>
  shouldStop: () => boolean
}

export function mailboxScopeHash(aliases: string[], folders: string[]): string {
  return createHash('sha256').update(JSON.stringify({ aliases: [...new Set(aliases.map(value => value.toLowerCase()))].sort(), folders: [...new Set(folders)].sort() })).digest('hex')
}

/** A fixed point is reached only after every selected folder finishes a round with no new business messages. */
export function needsHistoryReconciliation(hasMore: boolean, generationImported: number): boolean {
  return !hasMore && generationImported > 0
}

/** Sequential checkpoints are deliberate: an error must never skip the failing UID. */
export async function scanUidRange(input: RangeInput, deps: RangeDependencies) {
  if (input.start > input.end) return { imported: 0, skipped: 0, relevant: 0, complete: true }
  if (deps.shouldStop() || input.maxRelevant === 0) return { imported: 0, skipped: 0, relevant: 0, complete: false }
  const found = (await deps.search(input.start, input.end, input.since)).filter(uid => uid >= input.start && uid <= input.end).sort((a, b) => a - b)
  const uids = found.slice(0, input.maxScanned)
  let imported = 0
  let skipped = 0
  let relevant = 0
  let processed = 0
  let pendingUid: number | null = null
  let flushedUid: number | null = null
  try {
    for (const uid of uids) {
      if (deps.shouldStop() || relevant >= input.maxRelevant) break
      const header = await deps.readHeaders(uid, uids.slice(processed, processed + MAILBOX_HEADER_BATCH_SIZE))
      if (!header) {
        // An IMAP expunge between SEARCH and FETCH is safe to advance past.
        skipped++
      } else if (await deps.relevant(header.headers)) {
        if (header.size > MAX_RAW_MIME_BYTES) throw new MailboxError('MESSAGE_TOO_LARGE', 'A relevant message exceeds the 25 MiB import limit. The scan has stopped before this message.', 413)
        if (await deps.consume(uid, header)) imported++
        else skipped++
        relevant++
      } else skipped++
      pendingUid = uid
      processed++
      // A crash may replay one ten-header batch; message persistence is idempotent.
      // Batching avoids a remote transaction per unrelated/already imported email.
      if (processed % MAILBOX_HEADER_BATCH_SIZE === 0 && processed < found.length) {
        await deps.checkpoint(uid, false)
        flushedUid = uid
      }
    }
  } catch (error) {
    if (pendingUid !== null && pendingUid !== flushedUid) {
      try { await deps.checkpoint(pendingUid, false) } catch { /* Earlier durable cursor remains safe to replay. */ }
    }
    throw error
  }
  const complete = processed === found.length
  if (complete) await deps.checkpoint(input.end, true)
  else if (pendingUid !== null && pendingUid !== flushedUid) await deps.checkpoint(pendingUid, false)
  return { imported, skipped, relevant, complete }
}

type SyncDiagnostics = (event: { stage: string; code: string }) => void

export async function syncMailbox(input: { since?: string } = {}, diagnostics?: SyncDiagnostics, mode: keyof typeof SYNC_BUDGETS = 'scheduled') {
  // Acquisition and release can also fail while the database pool is busy.
  try {
    return await runSyncBatch(input, diagnostics, SYNC_BUDGETS[mode])
  } catch (error) {
    throw mailboxSyncError(error)
  }
}

async function runSyncBatch(input: { since?: string }, diagnostics: SyncDiagnostics | undefined, budget: { work: number; connection: number }) {
  const config = getMailboxConfig()
  if (!config.imap || !config.account) throw new MailboxError('MAILBOX_NOT_CONFIGURED', 'Configure the QQ mailbox address and IMAP authorization code first.', 503)
  const { account, imap } = config
  const requestedSince = input.since ? parseHistoryDate(input.since) : config.since
  const client = new ImapFlow({
    host: imap.host, port: imap.port, secure: true, auth: { user: imap.user, pass: imap.password },
    logger: false, disableAutoIdle: true, connectionTimeout: 12_000, greetingTimeout: 10_000, socketTimeout: 60_000,
    tls: { rejectUnauthorized: true },
  })
  const lockToken = randomUUID()
  await prisma.adminMailboxSyncState.upsert({ where: { account }, create: { account }, update: {} })
  const acquired = await prisma.adminMailboxSyncState.updateMany({
    where: { account, OR: [{ leaseUntil: null }, { leaseUntil: { lt: new Date() } }] },
    data: { lockToken, leaseUntil: new Date(Date.now() + SYNC_LEASE_MS) },
  })
  if (acquired.count !== 1) throw new MailboxError('SYNC_IN_PROGRESS', 'A mailbox sync is already running. Wait before trying again.', 409)
  let connectionFailure: MailboxError | undefined
  let deadlineReached = false
  client.on('error', error => {
    if (deadlineReached) return
    connectionFailure ??= mailboxSyncError(error)
  })
  const deadline = Date.now() + budget.work
  // Hard connection shutdown bounds hangs; incomplete work keeps its last checkpoint.
  // Remote database transactions may need to finish after the soft work deadline.
  const deadlineTimer = setTimeout(() => { deadlineReached = true; client.close() }, budget.connection)
  let imported = 0
  let skipped = 0
  let hasMore = false
  let checkedFolder = false
  let released = false
  let stage = 'CONNECT'
  try {
    await client.connect()
    stage = 'LIST_FOLDERS'
    const discovered = await client.list()
    const sentPaths = new Set(discovered.filter(folder => folder.specialUse === '\\Sent').map(folder => folder.path))
    const folders = [...new Set(config.folders || ['INBOX', ...sentPaths])]
    if (!config.folders && !sentPaths.size) throw new MailboxError('SENT_FOLDER_NOT_FOUND', 'The Sent folder could not be identified. Configure MAILBOX_IMAP_FOLDERS with the exact inbox and sent folder paths.', 503)
    // Scan incoming history first so QQ-address replies can be scoped by their known references.
    folders.sort((a, b) => Number(sentPaths.has(a)) - Number(sentPaths.has(b)))
    stage = 'LOAD_SYNC_SCOPE'
    const scopeHash = mailboxScopeHash(config.aliases, folders)
    let syncState = await prisma.adminMailboxSyncState.findUniqueOrThrow({ where: { account } })
    if (syncState.scopeHash !== scopeHash) {
      const updated = await prisma.adminMailboxSyncState.updateMany({ where: { account, lockToken, leaseUntil: { gt: new Date() } }, data: { scopeHash, scanGeneration: { increment: 1 }, generationImported: 0 } })
      if (updated.count !== 1) throw new MailboxError('SYNC_LEASE_LOST', 'The mailbox sync lease expired. Retry to resume safely.', 409)
      syncState = await prisma.adminMailboxSyncState.findUniqueOrThrow({ where: { account } })
    }
    const scanGeneration = syncState.scanGeneration
    const cursors = await prisma.adminMailboxCursor.findMany({ where: { account, folder: { in: folders } }, orderBy: { since: 'asc' } })
    const oldestCursor = cursors[0]
    // Header-only sets avoid one remote DB round trip for each unrelated or already imported message.
    const existingHeaders = await prisma.adminMailboxMessage.findMany({ where: { account }, select: { messageId: true, references: true, inReplyTo: true } })
    const existingMessageIds = new Set(existingHeaders.flatMap(row => row.messageId ? [row.messageId] : []))
    const knownReferenceIds = new Set(existingHeaders.flatMap(row => [...(row.messageId ? [row.messageId] : []), ...row.references, ...row.inReplyTo]))
    let inboxBackfillPending = false
    for (const folder of folders) {
      if (connectionFailure) throw connectionFailure
      if (Date.now() >= deadline || (sentPaths.has(folder) && inboxBackfillPending)) { hasMore = true; continue }
      stage = 'OPEN_FOLDER'
      const folderLock = await client.getMailboxLock(folder, { readOnly: true })
      try {
        const mailbox = client.mailbox
        if (!mailbox || !mailbox.readOnly) throw new MailboxError('READ_ONLY_REQUIRED', 'The server did not open the mailbox in read-only mode.', 503)
        const uidValidity = String(mailbox.uidValidity)
        const upper = Math.max(0, mailbox.uidNext - 1)
        const key = { account_folder: { account, folder } }
        const withCursorLease = async <T>(write: (tx: Prisma.TransactionClient) => Promise<T>) => {
          return prisma.$transaction(async tx => {
            const owned = await tx.adminMailboxSyncState.updateMany({
              where: { account, lockToken, scanGeneration, leaseUntil: { gt: new Date() } },
              data: { leaseUntil: new Date(Date.now() + SYNC_LEASE_MS) },
            })
            if (owned.count !== 1) throw new MailboxError('SYNC_LEASE_LOST', 'The mailbox sync lease expired. Retry to resume safely.', 409)
            return write(tx)
          }, { maxWait: 10_000, timeout: 15_000 })
        }
        const checkpointCursor = async (data: Prisma.AdminMailboxCursorUpdateInput) => {
          stage = 'CHECKPOINT'
          await withCursorLease(tx => tx.adminMailboxCursor.update({ where: key, data }))
        }
        stage = 'LOAD_CURSOR'
        let cursor = cursors.find(item => item.folder === folder)
        // Preserve the original default history boundary between days. An explicitly earlier date expands history.
        const since = !input.since && !process.env.MAILBOX_SYNC_SINCE ? cursor?.since || oldestCursor?.since || requestedSince : requestedSince
        if (!cursor || cursor.uidValidity !== uidValidity || cursor.since.getTime() !== since.getTime() || cursor.scanGeneration !== scanGeneration) {
          cursor = await withCursorLease(tx => tx.adminMailboxCursor.upsert({ where: key, create: {
            account, folder, since, uidValidity, backfillUpperUid: upper, latestUid: upper, scanGeneration,
          }, update: { since, uidValidity, backfillUid: 0, backfillUpperUid: upper, latestUid: upper, backfillComplete: false, scanGeneration } }))
        }
        const readHeaders = createMailboxHeaderReader(client)
        const metadataByHeaders = new WeakMap<Buffer, Awaited<ReturnType<typeof parseMailboxHeaders>>>()
        const baseDependencies = {
          search: async (start: number, end: number, history: Date) => {
            stage = 'SEARCH'
            const result = await client.search({ uid: `${start}:${end}`, since: history }, { uid: true, strict: true })
            if (!Array.isArray(result)) throw new MailboxError('IMAP_SEARCH_FAILED', 'Mailbox search did not complete. Sync can be retried.', 503)
            return result
          },
          readHeaders: async (uid: number, nextUids: readonly number[]) => {
            stage = 'FETCH_HEADERS'
            return readHeaders(uid, nextUids)
          },
          relevant: async (raw: Buffer) => {
            stage = 'CHECK_BUSINESS_SCOPE'
            const metadata = await parseMailboxHeaders(raw)
            metadataByHeaders.set(raw, metadata)
            return isScopedMailboxMessage(metadata, config.aliases, knownReferenceIds)
          },
          consume: async (uid: number, header: Header) => {
            const metadata = metadataByHeaders.get(header.headers)
            if (metadata?.messageId && existingMessageIds.has(metadata.messageId)) return false
            stage = 'DOWNLOAD_MIME'
            const source = await client.fetchOne(uid, { source: { start: 0, maxLength: MAX_RAW_MIME_BYTES + 1 } }, { uid: true })
            if (!source || !source.source) throw new MailboxError('IMAP_SOURCE_MISSING', 'A relevant message could not be downloaded. Sync can be retried.', 503)
            stage = 'PARSE_MIME'
            const parsed = await parseMailboxMime(source.source, header.internalDate)
            stage = 'SAVE_MESSAGE'
            const result = await persistMailboxMessage(account, parsed, config.ownAddresses, { lockToken, scanGeneration })
            if (parsed.messageId) existingMessageIds.add(parsed.messageId)
            for (const reference of [...parsed.references, ...parsed.inReplyTo, ...(parsed.messageId ? [parsed.messageId] : [])]) knownReferenceIds.add(reference)
            return result.imported
          },
          shouldStop: () => Date.now() >= deadline || !!connectionFailure || deadlineReached,
        }
        const newResult = await scanUidRange({ start: cursor.latestUid + 1, end: upper, since: cursor.since, maxRelevant: cursor.backfillComplete ? MAX_RELEVANT_PER_FOLDER : 25, maxScanned: MAX_HEADERS_PER_PASS }, {
          ...baseDependencies,
          checkpoint: async uid => { await checkpointCursor({ latestUid: uid }) },
        })
        imported += newResult.imported
        skipped += newResult.skipped
        hasMore ||= !newResult.complete
        checkedFolder ||= cursor.backfillComplete && newResult.complete
        if (!cursor.backfillComplete) {
          const backfillResult = await scanUidRange({ start: cursor.backfillUid + 1, end: cursor.backfillUpperUid, since: cursor.since, maxRelevant: MAX_RELEVANT_PER_FOLDER - newResult.relevant, maxScanned: MAX_HEADERS_PER_PASS }, {
            ...baseDependencies,
            checkpoint: async (uid, complete) => {
              await checkpointCursor({
                backfillUid: uid,
                // Replay mail that arrived during backfill once its historical references are known.
                // Existing business messages are deduplicated, while direct QQ-address replies can now be scoped.
                ...(complete ? { backfillComplete: true, latestUid: cursor.backfillUpperUid } : {}),
              })
            },
          })
          if (cursor.backfillUpperUid === 0) await checkpointCursor({ backfillComplete: true, latestUid: 0 })
          imported += backfillResult.imported
          skipped += backfillResult.skipped
          hasMore ||= !backfillResult.complete
          checkedFolder ||= backfillResult.complete
          hasMore ||= backfillResult.complete && upper > cursor.backfillUpperUid
          if (!sentPaths.has(folder)) inboxBackfillPending ||= !backfillResult.complete
        }
      } finally { folderLock.release() }
    }
    if (connectionFailure) throw connectionFailure
    if (!checkedFolder && !imported && !skipped) {
      throw new MailboxError('SYNC_TIME_BUDGET', 'The sync batch ran out of time before checking mail. Retry to resume.', 503)
    }
    hasMore ||= deadlineReached
    stage = 'RECONCILE_HISTORY'
    const currentState = await prisma.adminMailboxSyncState.findUniqueOrThrow({ where: { account } })
    const completion: Prisma.AdminMailboxSyncStateUpdateManyMutationInput = {}
    if (needsHistoryReconciliation(hasMore, currentState.generationImported)) {
      let rescan = currentState.generationImported > MAX_DISCOVERY_IDS
      let deferred = Date.now() >= deadline
      const probeHadFullBatch = imported === 0 && skipped === 0
      if (!rescan && !deferred) {
        // Counter and message creation commit atomically. Excluding app replies makes the latest N rows
        // exactly the IMAP imports accumulated over this round, including prior interrupted batches.
        // One SQL snapshot prevents a concurrent app send from entering the latest-N import set.
        const newlyImported = await prisma.$queryRaw<{ messageId: string | null; references: string[]; inReplyTo: string[] }[]>(Prisma.sql`
          SELECT m."messageId", m."references", m."inReplyTo" FROM "admin_mailbox_messages" m
          WHERE m."account" = ${account} AND NOT EXISTS (
            SELECT 1 FROM "admin_mailbox_send_attempts" a
            WHERE a."account" = m."account" AND a."outboundMessageId" = m."id"
          ) ORDER BY m."createdAt" DESC, m."id" DESC LIMIT ${currentState.generationImported}
        `)
        const plan = planMailboxDiscovery(newlyImported, existingMessageIds)
        rescan = plan.conservativeRescan || newlyImported.length !== currentState.generationImported
        if (!rescan && plan.ids.length) {
          stage = 'DISCOVER_REFERENCED_HISTORY'
          const frontiers = await prisma.adminMailboxCursor.findMany({
            where: { account, folder: { in: folders }, scanGeneration },
            select: { folder: true, since: true, latestUid: true, uidValidity: true },
          })
          const outcome = frontiers.length === folders.length
            ? await probeMailboxReferences(client, frontiers, plan, existingMessageIds, deadline)
            : 'rescan'
          rescan = outcome === 'rescan'
          deferred = outcome === 'deferred'
        }
      }
      // If a fresh batch still cannot finish the probe, the persisted history cursor
      // provides forward progress; repeatedly restarting the same probe would not.
      if (deferred && probeHadFullBatch) rescan = true
      if (rescan) {
        // A new scope ID actually matched an unimported historical message (or exceeded the bounded probe).
        completion.scanGeneration = { increment: 1 }
        completion.generationImported = 0
        hasMore = true
      } else if (deferred) {
        // Keep the durable dirty counter and retry a fresh bounded probe on the next batch.
        hasMore = true
      } else {
        // No newly linked history. The next idle run can skip discovery entirely.
        completion.generationImported = 0
      }
    }
    const lastSyncedAt = new Date()
    stage = 'SAVE_COMPLETION'
    // A stale worker cannot announce success or clear another worker's dirty counter.
    const saved = await prisma.adminMailboxSyncState.updateMany({
      where: { account, lockToken, scanGeneration, leaseUntil: { gt: lastSyncedAt } },
      data: { ...completion, lastSyncedAt, lockToken: null, leaseUntil: null },
    })
    if (saved.count !== 1) throw new MailboxError('SYNC_LEASE_LOST', 'The mailbox sync lease expired. Retry to resume safely.', 409)
    released = true
    return { imported, skipped, hasMore, lastSyncedAt: lastSyncedAt.toISOString() }
  } catch (error) {
    const failure = error instanceof MailboxError ? error
      : deadlineReached ? new MailboxError('SYNC_TIME_BUDGET', 'The sync batch reached its time budget. Completed messages were saved. Retry to resume.', 503)
      : mailboxSyncError(error)
    diagnostics?.({ stage, code: failure.code })
    throw failure
  } finally {
    clearTimeout(deadlineTimer)
    client.close()
    if (!released) {
      // Preserve the primary failure, especially a non-retryable rejection. The lease expires on its own.
      try {
        await prisma.adminMailboxSyncState.updateMany({ where: { account, lockToken }, data: { lockToken: null, leaseUntil: null } })
      } catch (error) {
        diagnostics?.({ stage: 'RELEASE_LEASE', code: mailboxSyncError(error).code })
      }
    }
  }
}
