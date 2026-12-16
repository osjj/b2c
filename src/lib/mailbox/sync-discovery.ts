import type { ImapFlow, MailboxObject, SearchObject } from 'imapflow'
import { discoveryCandidateNeedsRescan, MAX_DISCOVERY_CANDIDATES, type MailboxDiscoveryPlan } from './discovery'
import { MailboxError } from './errors'
import { parseMailboxHeaders } from './mime'
import { createMailboxHeaderReader, MAILBOX_HEADER_BATCH_SIZE } from './sync-headers'

// QQ can spend the entire request evaluating a single nested HEADER OR query.
// For ordinary windows fetch only the three threading fields and match exact IDs locally.
const MAX_LOCAL_REFERENCE_HEADERS = 1_000
const REMOTE_SEARCH_TIMEOUT_MS = 10_000
type DiscoveryCursor = { folder: string; since: Date; latestUid: number; uidValidity: string }
type DiscoveryClient = Pick<ImapFlow, 'fetchAll' | 'fetchOne' | 'close'> & {
  mailbox: Pick<MailboxObject, 'readOnly' | 'uidValidity'> | false
  getMailboxLock(folder: string, options: { readOnly: true }): Promise<{ release(): void }>
  search(query: SearchObject, options: { uid: true; strict: true }): Promise<number[] | false | undefined>
}

// A rejected or stalled optional optimization must never strand the durable discovery counter.
// Closing this connection is safe only because the caller transitions to a resumable rescan.
async function searchLargeWindow(client: DiscoveryClient, query: SearchObject) {
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; client.close() }, REMOTE_SEARCH_TIMEOUT_MS)
  try {
    const result = await client.search(query, { uid: true, strict: true })
    return timedOut ? false : result
  } catch (error) {
    if (timedOut) return false
    throw error
  } finally {
    clearTimeout(timer)
  }
}

export async function probeMailboxReferences(
  client: DiscoveryClient,
  cursors: readonly DiscoveryCursor[],
  plan: MailboxDiscoveryPlan,
  existingIds: ReadonlySet<string>,
  deadline: number,
): Promise<'clear' | 'deferred' | 'rescan'> {
  if (plan.conservativeRescan) return 'rescan'
  if (!plan.ids.length) return 'clear'
  const targetIds = new Set(plan.ids)
  let localRemaining = MAX_LOCAL_REFERENCE_HEADERS
  let remoteRemaining = MAX_DISCOVERY_CANDIDATES
  for (const cursor of cursors) {
    if (cursor.latestUid < 1) continue
    if (Date.now() >= deadline) return 'deferred'
    const lock = await client.getMailboxLock(cursor.folder, { readOnly: true })
    try {
      if (!client.mailbox || !client.mailbox.readOnly) throw new MailboxError('READ_ONLY_REQUIRED', 'The server did not open the mailbox in read-only mode.', 503)
      if (String(client.mailbox.uidValidity) !== cursor.uidValidity) return 'rescan'
      if (Date.now() >= deadline) return 'deferred'
      const window = { since: cursor.since, uid: `1:${cursor.latestUid}` }
      const uids = await client.search(window, { uid: true, strict: true })
      if (!Array.isArray(uids)) throw new MailboxError('IMAP_SEARCH_FAILED', 'Mailbox search did not complete. Sync can be retried.', 503)
      let candidates = uids
      if (uids.length <= localRemaining) {
        localRemaining -= uids.length
      } else {
        const matches = new Set<number>()
        for (const query of plan.queries) {
          if (Date.now() >= deadline) return 'deferred'
          const found = await searchLargeWindow(client, { ...query, ...window })
          if (!Array.isArray(found)) return 'rescan'
          for (const uid of found) {
            matches.add(uid)
            if (matches.size > remoteRemaining) return 'rescan'
          }
        }
        remoteRemaining -= matches.size
        candidates = [...matches]
      }
      const read = createMailboxHeaderReader(client, 'references')
      candidates = candidates.filter(uid => uid >= 1 && uid <= cursor.latestUid)
      for (const [index, uid] of candidates.entries()) {
        if (Date.now() >= deadline) return 'deferred'
        const header = await read(uid, candidates.slice(index, index + MAILBOX_HEADER_BATCH_SIZE))
        if (!header) continue
        const metadata = await parseMailboxHeaders(header.headers)
        // Only exact links to this round can have changed scope. Never match addresses or subjects here.
        if (discoveryCandidateNeedsRescan(metadata, existingIds, targetIds, [])) return 'rescan'
      }
    } finally {
      lock.release()
    }
  }
  return 'clear'
}
