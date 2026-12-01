import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { mailboxReadThroughSchema } from './types'
import { isOutboundMailboxMessage } from './mime'

test('self-delivered website RFQ notifications classify as inbound rather than outbound', () => {
  const own = ['sales@laifappe.com', 'ops@qq.com']
  assert.equal(isOutboundMailboxMessage({
    from: { address: 'sales@laifappe.com' },
    to: [{ address: 'sales@laifappe.com' }],
    cc: [],
  }, own), false)
  assert.equal(isOutboundMailboxMessage({
    from: { address: 'sales@laifappe.com' },
    to: [{ address: 'buyer@example.com' }],
    cc: [],
  }, own), true)
  assert.equal(isOutboundMailboxMessage({
    from: { address: 'buyer@example.com' },
    to: [{ address: 'sales@laifappe.com' }],
    cc: [],
  }, own), false)
})

test('reader snapshot accepts PostgreSQL xid ranges and rejects malformed or oversized input', () => {
  for (const token of ['7:7:', '7:12:7,8,11', '4294967297:4294967299:4294967298'])
    assert.equal(mailboxReadThroughSchema.safeParse(token).success, true)
  for (const token of ['', '1:1', '0:2:', '12:7:', '7:12:12', '7:12:6', '7:12:9,8', '7:12:8,8', '3:18446744073709551616:', '1:9:' + '2,'.repeat(50_000)])
    assert.equal(mailboxReadThroughSchema.safeParse(token).success, false)
})

// Opt in with a migrated disposable PostgreSQL database. The default test run
// does not initialize Prisma or use the application's database for this case.
const testDatabase = process.env.MAILBOX_TEST_DATABASE_URL
test('opening a conversation cannot consume a concurrent historical import', { skip: !testDatabase }, async (t) => {
  const account = `mailbox-${randomUUID()}@example.test`
  process.env.DATABASE_URL = testDatabase
  process.env.MAILBOX_IMAP_USER = account
  process.env.MAILBOX_IMAP_PASSWORD = 'fixture'
  process.env.MAILBOX_ALIASES = account
  process.env.SMTP2GO_DEFAULT_SENDER = account
  const { prisma } = await import('@/lib/prisma')
  const { parseMailboxMime } = await import('./mime')
  const { getMailboxThread, listMailboxThreads, markMailboxThread, persistMailboxMessage } = await import('./store')
  t.after(async () => {
    try { await prisma.adminMailboxMessage.deleteMany({ where: { account } }) }
    finally { await prisma.$disconnect() }
  })
  const parsed = await parseMailboxMime(Buffer.from(`From: client@example.test\r\nTo: ${account}\r\nMessage-ID: <one@example.test>\r\nSubject: Quote\r\n\r\nExample`))
  await persistMailboxMessage(account, parsed, [account])
  const first = await prisma.adminMailboxMessage.findFirstOrThrow({ where: { account } })
  let signalInsert = () => {}
  let commit = () => {}
  const inserted = new Promise<void>((resolve) => { signalInsert = resolve })
  const release = new Promise<void>((resolve) => { commit = resolve })
  const concurrent = prisma.$transaction(async tx => {
    await tx.adminMailboxMessage.create({ data: {
      account, direction: 'INBOUND', unread: true, dedupeKey: 'id:backfill', threadKey: first.threadKey,
      fromAddress: 'client@example.test', replyTo: [], to: [], cc: [], subject: 'Historical reply',
      textBody: '', sentAt: new Date('2002-01-01'), references: [], inReplyTo: [], attachments: [],
    } })
    signalInsert()
    await release
  })
  let readThrough: string
  try {
    await Promise.race([inserted, concurrent])
    const detail = await getMailboxThread(first.threadKey)
    assert.equal(detail.total, 1)
    readThrough = mailboxReadThroughSchema.parse(detail.readThrough)
  } finally {
    commit()
    await concurrent
  }
  assert.deepEqual(await markMailboxThread(first.threadKey, true, readThrough), { unread: true })
  const rows = await prisma.adminMailboxMessage.findMany({ where: { account }, orderBy: { sentAt: 'asc' } })
  assert.deepEqual(rows.map(row => row.unread), [true, false])
  assert.equal((await listMailboxThreads(1, 'Quote', true)).threads.length, 1)
  assert.equal((await listMailboxThreads(1, 'missing', true)).unreadTotal, 1)
  assert.deepEqual(await markMailboxThread(first.threadKey, true), { unread: false })
  assert.equal((await persistMailboxMessage(account, parsed, [account])).imported, false)
  assert.equal((await listMailboxThreads(1, '', true)).total, 0)
  assert.deepEqual(await markMailboxThread(first.threadKey, false), { unread: true })
})

test('a sent-history link includes an older message only from the requested account and conversation', { skip: !testDatabase }, async (t) => {
  const account = `history-${randomUUID()}@example.test`
  process.env.DATABASE_URL = testDatabase
  process.env.MAILBOX_IMAP_USER = account
  process.env.MAILBOX_ALIASES = account
  process.env.SMTP2GO_DEFAULT_SENDER = account
  const { prisma } = await import('@/lib/prisma')
  const { getMailboxThread } = await import('./store')
  const otherAccount = `other-${account}`
  t.after(async () => {
    try { await prisma.adminMailboxMessage.deleteMany({ where: { account: { in: [account, otherAccount] } } }) }
    finally { await prisma.$disconnect() }
  })
  const threadKey = '1'.repeat(64)
  const messages = Array.from({ length: 102 }, (_, index) => ({
    id: randomUUID(), account, threadKey, direction: 'OUTBOUND' as const, dedupeKey: 'link-' + index,
    sentAt: new Date(Date.UTC(2020, 0, 1, 0, index)), subject: 'History', textBody: '', fromAddress: account,
    to: [], cc: [], replyTo: [], references: [], inReplyTo: [], attachments: [],
  }))
  const foreignMessage = { ...messages[0], account: otherAccount, id: randomUUID() }
  const otherThread = { ...messages[0], threadKey: '2'.repeat(64), id: randomUUID(), dedupeKey: 'other-thread' }
  await prisma.adminMailboxMessage.createMany({ data: [...messages, foreignMessage, otherThread] })

  const recent = await getMailboxThread(threadKey)
  assert.equal(recent.messages.length, 100)
  const oldest = await getMailboxThread(threadKey, messages[0].id)
  assert.equal(oldest.total, 102)
  assert.equal(oldest.truncated, true)
  assert.deepEqual(oldest.messages.map(row => row.id), [messages[0].id, ...recent.messages.map(row => row.id)])
  assert.equal((await getMailboxThread(threadKey, messages[101].id)).messages.length, 100)
  for (const outside of [otherThread, foreignMessage]) {
    await assert.rejects(getMailboxThread(threadKey, outside.id), { code: 'NOT_FOUND' })
  }
})
