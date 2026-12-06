import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { adminSentHistoryPageSchema, manualSentMessageSchema } from '../admin-sent-history-types'

test('legacy manual history without CC decodes as an empty list', () => {
  const legacy = {
    id: 'legacy-message', sender: 'sales@example.test', recipients: ['buyer@example.test'],
    subject: 'Legacy message', messageMode: 'html', previewText: 'Body', textBody: 'Body',
    attachments: [], sentBy: 'Sales', createdAt: '2026-10-15T00:00:00Z',
  }
  assert.deepEqual(manualSentMessageSchema.parse(legacy).cc, [])
})

const testDatabase = process.env.MAILBOX_TEST_DATABASE_URL
test('unified sent history pages, classifies and searches both stores with actual recipients', { skip: !testDatabase }, async (t) => {
  const seed = randomUUID()
  const account = `sales-${seed}@example.test`
  const other = `other-${seed}@example.test`
  const recipient = `buyer_${seed}@example.test`
  const mailboxId = `same-id-${seed}`
  const composeId = `new-mail-${seed}`
  const copyRecipient = `dispatch-${seed}@example.test`
  const date = new Date('2026-10-15T00:00:00Z')
  process.env.DATABASE_URL = testDatabase
  process.env.MAILBOX_IMAP_USER = account
  process.env.MAILBOX_ALIASES = account
  process.env.SMTP2GO_DEFAULT_SENDER = account
  const { prisma } = await import('../prisma')
  const { getAdminSentHistory } = await import('../admin-sent-history')
  const { checkAdminEmailRecipients, createAdminEmailMessage } = await import('../admin-email-store')
  t.after(async () => {
    try {
      await prisma.adminEmailMessage.deleteMany({ where: { id: { in: [mailboxId, composeId] } } })
      await prisma.adminMailboxSendAttempt.deleteMany({ where: { account: { in: [account, other] } } })
      await prisma.adminMailboxMessage.deleteMany({ where: { account: { in: [account, other] } } })
    } finally { await prisma.$disconnect() }
  })
  await prisma.adminEmailMessage.create({ data: {
    id: mailboxId, sender: account, subject: 'Manual', messageMode: 'html', previewText: 'preview', htmlBody: '<b>body</b>',
    textBody: 'Body', sentBy: 'Sales', createdAt: date, recipients: { create: { recipient, recipientNormalized: recipient.toLowerCase() } },
    attachments: { create: { filename: 'quote.pdf', contentType: 'application/pdf', sizeBytes: 10, storageKey: 'private', sha256: 'checksum' } },
  } })
  const base = {
    account, direction: 'OUTBOUND' as const, dedupeKey: '1', threadKey: seed, fromAddress: account,
    replyTo: [], to: [{ address: 'agency@example.test' }], cc: [{ address: recipient, name: 'Buyer' }],
    subject: 'Grouped', textBody: '', sentAt: date, references: [], inReplyTo: [], attachments: [],
  }
  await prisma.adminMailboxMessage.createMany({ data: [
    { ...base, id: mailboxId },
    { ...base, id: 'reply-' + seed, dedupeKey: '2', sentAt: new Date(date.getTime() + 1000) },
    { ...base, id: 'incoming-' + seed, dedupeKey: '3', direction: 'INBOUND' },
    { ...base, id: 'other-' + seed, account: other },
    { ...base, id: 'wildcard-' + seed, dedupeKey: '4', cc: [{ address: recipient.replace('_', 'x') }] },
  ] })
  await prisma.adminMailboxSendAttempt.createMany({ data: [
    { account, parentId: 'incoming-' + seed, payloadHash: seed, messageId: 'reply-' + seed, requestKey: randomUUID(), status: 'SENT', outboundMessageId: 'reply-' + seed },
    { account, parentId: 'incoming-' + seed, payloadHash: seed, messageId: mailboxId, requestKey: randomUUID(), status: 'FAILED', outboundMessageId: mailboxId },
  ] })
  const query = recipient.toUpperCase().split('@')[0]
  const first = adminSentHistoryPageSchema.parse(await getAdminSentHistory({ page: 1, pageSize: 2, query }))
  assert.equal(first.total, 3)
  assert.deepEqual(first.items.map(item => item.source), ['reply', 'synced'])
  assert.deepEqual(first.items[0].cc, [recipient])
  const last = await getAdminSentHistory({ page: 500, pageSize: 2, query })
  assert.equal(last.page, 2)
  assert.equal(last.items[0].source, 'manual')
  if (last.items[0].source !== 'manual') throw new Error('Missing independent sent message')
  assert.deepEqual(last.items[0].to, [recipient])
  assert.deepEqual(last.items[0].cc, [])
  assert.equal(last.items[0].id, first.items[1].id)
  assert.equal(last.items[0].manual.htmlBody, '<b>body</b>')
  assert.equal(last.items[0].manual.attachments[0].canDownload, true)
  assert.equal(Object.hasOwn(last.items[0].manual.attachments[0], 'storageKey'), false)

  await createAdminEmailMessage({
    id: composeId, sender: account, recipients: [recipient], cc: [copyRecipient],
    subject: 'Shipment confirmation', messageMode: 'html', previewText: 'Body',
    htmlBody: '<b>Body</b>', textBody: 'Body', sentBy: 'Sales', attachments: [],
  })
  const copied = adminSentHistoryPageSchema.parse(await getAdminSentHistory({ query: copyRecipient.toUpperCase() }))
  assert.equal(copied.total, 1)
  assert.equal(copied.items[0].source, 'manual')
  if (copied.items[0].source !== 'manual') throw new Error('Missing manual message matched by CC')
  assert.deepEqual(copied.items[0].to, [recipient])
  assert.deepEqual(copied.items[0].cc, [copyRecipient])
  assert.deepEqual(copied.items[0].manual.cc, [copyRecipient])
  const [copyHistory] = await checkAdminEmailRecipients([copyRecipient])
  assert.equal(copyHistory.sentCount, 1)
  assert.equal(copyHistory.latestSource, 'manual')

  delete process.env.MAILBOX_IMAP_USER
  const standalone = await getAdminSentHistory({ query })
  assert.deepEqual(standalone.items.map(item => item.id).sort(), [composeId, mailboxId].sort())
})
