import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { ImapFlow, type FetchQueryObject } from 'imapflow'

// Exercise the actual cursor, deduplication, and lease transactions only on an opt-in test database.
const testDatabase = process.env.MAILBOX_TEST_DATABASE_URL
test('interrupted web sync resumes at the failed UID and only an active owner can confirm completion', { skip: !testDatabase }, async t => {
  const account = `sync-${randomUUID()}@example.test`
  Object.assign(process.env, {
    DATABASE_URL: testDatabase, MAILBOX_IMAP_USER: account, MAILBOX_IMAP_PASSWORD: 'fixture',
    MAILBOX_IMAP_HOST: '127.0.0.1', MAILBOX_IMAP_FOLDERS: 'INBOX', MAILBOX_ALIASES: account, SMTP2GO_DEFAULT_SENDER: account,
  })
  const { prisma } = await import('@/lib/prisma')
  const { syncMailbox } = await import('./sync')
  const where = { account }
  t.after(async () => {
    try {
      await prisma.adminMailboxCursor.deleteMany({ where })
      await prisma.adminMailboxMessage.deleteMany({ where })
      await prisma.adminMailboxSyncState.deleteMany({ where })
    } finally { await prisma.$disconnect() }
  })

  const downloads: number[] = []
  const searches: string[] = []
  const headers = (uid: number) => Buffer.from(`From: buyer@example.test\r\nTo: ${account}\r\nMessage-ID: <${uid}@example.test>\r\n\r\n`)
  const row = (uid: number) => ({ uid, seq: uid, headers: headers(uid), size: headers(uid).length + 4 })
  let interrupt = true
  let loseLease = false
  let slowSetup = true
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const imap = ImapFlow.prototype
  t.mock.method(imap, 'connect', async () => {})
  t.mock.method(imap, 'close', () => {})
  t.mock.method(imap, 'list', async () => {
    if (slowSetup) now += 21_000
    return []
  })
  t.mock.method(imap, 'getMailboxLock', async function (this: ImapFlow, folder: string, options: { readOnly: boolean }) {
    assert.equal(folder, 'INBOX')
    assert.equal(options.readOnly, true)
    Object.assign(this, { mailbox: { uidValidity: BigInt(8), uidNext: 4, readOnly: true } })
    if (loseLease) await prisma.adminMailboxSyncState.update({ where, data: { lockToken: 'new-owner' } })
    return { release() {} }
  })
  t.mock.method(imap, 'search', async ({ uid }: { uid: string }) => {
    searches.push(uid)
    return [1, 2, 3].filter(id => id >= Number(uid.split(':')[0]))
  })
  t.mock.method(imap, 'fetchAll', async (uids: number[]) => uids.map(row).reverse())
  t.mock.method(imap, 'fetchOne', async (uid: number, query: FetchQueryObject) => {
    if (!query.source) return row(uid)
    downloads.push(uid)
    if (uid === 2 && interrupt) throw Object.assign(new Error('private'), { code: 'NoConnection' })
    return { ...row(uid), source: Buffer.concat([headers(uid), Buffer.from('Body')]) }
  })
  const run = () => syncMailbox({ since: '2026-01-01' }, undefined, 'interactive')
  const state = () => prisma.adminMailboxSyncState.findUniqueOrThrow({ where })
  await assert.rejects(run(), { code: 'SYNC_TIME_BUDGET' })
  assert.equal((await state()).lastSyncedAt, null)
  assert.equal(searches.length, 0)
  slowSetup = false
  await assert.rejects(run(), { code: 'IMAP_CONNECTION_FAILED' })
  const partial = await state()
  assert.equal(partial.lockToken, null)
  assert.equal(partial.lastSyncedAt, null)
  assert.equal(partial.generationImported, 1)
  assert.equal((await prisma.adminMailboxCursor.findFirstOrThrow({ where })).backfillUid, 1)

  interrupt = false
  const result = await run()
  assert.equal(result.imported, 2)
  assert.equal(result.hasMore, false)
  assert.deepEqual(downloads, [1, 2, 2, 3])
  assert.deepEqual(searches, ['1:3', '2:3', '1:3'])
  assert.equal(await prisma.adminMailboxMessage.count({ where: { account, unread: true } }), 3)
  const finished = await state()
  assert.equal(finished.generationImported, 0)
  assert.equal(finished.lastSyncedAt?.toISOString(), result.lastSyncedAt)
  assert.equal(finished.leaseUntil, null)

  loseLease = true
  await assert.rejects(run(), { code: 'SYNC_LEASE_LOST' })
  await assert.rejects(run(), { code: 'SYNC_IN_PROGRESS' })
  const concurrent = await state()
  assert.equal(concurrent.lockToken, 'new-owner')
  assert.equal(concurrent.lastSyncedAt?.toISOString(), result.lastSyncedAt)
  assert.equal(searches.length, 3, 'idle sync must not recheck history')
})
