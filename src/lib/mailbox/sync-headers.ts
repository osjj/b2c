import type { FetchMessageObject, ImapFlow } from 'imapflow'
import { MailboxError } from './errors'

export const MAILBOX_HEADER_BATCH_SIZE = 10
const REFERENCE_FIELDS = ['MESSAGE-ID', 'REFERENCES', 'IN-REPLY-TO']
const HEADER_FIELDS = ['FROM', 'TO', 'CC', 'REPLY-TO', 'SUBJECT', ...REFERENCE_FIELDS, 'DELIVERED-TO', 'X-ORIGINAL-TO', 'ENVELOPE-TO', 'DATE']

export type Header = { headers: Buffer; size: number; internalDate: Date }

function incompleteHeaders() {
  return new MailboxError('IMAP_INCOMPLETE_RESPONSE', 'The mailbox returned incomplete message headers. Sync can be retried.', 503)
}

/** Use one reader per locked folder. Finish the whole FETCH before any caller downloads MIME. */
export function createMailboxHeaderReader(client: Pick<ImapFlow, 'fetchAll' | 'fetchOne'>, mode: 'full' | 'references' = 'full') {
  const query = { headers: mode === 'references' ? REFERENCE_FIELDS : HEADER_FIELDS, size: true, internalDate: true }
  const batch = new Map<number, Header | undefined>()

  function headerFromFetch(value: FetchMessageObject): Header | undefined {
    if (!value.headers || (mode === 'full' && !value.headers.length)) return
    if (typeof value.size !== 'number' || !Number.isSafeInteger(value.size) || value.size < 0) return
    return { headers: value.headers, size: value.size, internalDate: value.internalDate instanceof Date ? value.internalDate : new Date() }
  }

  return async function readHeaders(uid: number, nextUids: readonly number[]): Promise<Header | null> {
    if (!batch.has(uid)) {
      batch.clear()
      const uids = nextUids.slice(0, MAILBOX_HEADER_BATCH_SIZE)
      if (uids[0] !== uid || uids.some(id => !Number.isInteger(id) || id < 1 || id > 0xffffffff)) throw incompleteHeaders()
      if (uids.length > 1) {
        const rows = await client.fetchAll(uids, query, { uid: true })
        for (const id of uids) {
          // Ignore unsolicited rows. A split response needs fetchOne's row merging.
          const matches = rows.filter(row => row.uid === id)
          batch.set(id, matches.length === 1 ? headerFromFetch(matches[0]) : undefined)
        }
      }
    }
    const cached = batch.get(uid)
    batch.delete(uid)
    if (cached) return cached

    const row = await client.fetchOne(uid, query, { uid: true })
    if (row === false) return null
    const header = row?.uid === uid ? headerFromFetch(row) : undefined
    if (!header) throw incompleteHeaders()
    return header
  }
}
