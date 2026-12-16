import assert from 'node:assert/strict'
import test from 'node:test'
import { planMailboxDiscovery } from './discovery'
import { probeMailboxReferences } from './sync-discovery'

type Client = Parameters<typeof probeMailboxReferences>[0]
const inbox = { folder: 'INBOX', since: new Date('2026-11-17'), latestUid: 2000, uidValidity: '7' }
const sent = { ...inbox, folder: 'Sent', latestUid: 184 }
const root = '<root@example.com>'
const existing = new Set([root])
const plan = planMailboxDiscovery([{ messageId: root, references: [], inReplyTo: [] }], existing)
const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1)
const fields = { headers: ['MESSAGE-ID', 'REFERENCES', 'IN-REPLY-TO'], size: true, internalDate: true }

function fixture(search: Client['search'], headers: Record<number, string> = {}) {
  const released: string[] = []
  const batches: number[][] = []
  const message = (uid: number) => ({
    seq: uid, uid, size: 100, headers: Buffer.from((headers[uid] ?? 'Message-ID: <unrelated@example.com>') + '\r\n\r\n'),
  })
  const client: Client = {
    mailbox: { readOnly: true, uidValidity: BigInt(7) },
    getMailboxLock: async (folder, options) => {
      assert.deepEqual(options, { readOnly: true })
      return { release: () => released.push(folder) }
    },
    search: (query, options) => {
      assert.deepEqual(options, { uid: true, strict: true })
      return search(query, options)
    },
    fetchAll: async (uids, query, options) => {
      assert.ok(Array.isArray(uids))
      assert.deepEqual(query, fields)
      assert.deepEqual(options, { uid: true })
      batches.push(uids)
      return uids.map(message)
    },
    fetchOne: async (uid, query, options) => {
      assert.deepEqual(query, fields)
      assert.deepEqual(options, { uid: true })
      batches.push([Number(uid)])
      return message(Number(uid))
    },
    close: () => assert.fail('unexpected connection shutdown'),
  }
  const probe = (cursors = [inbox], deadline = Infinity) => probeMailboxReferences(client, cursors, plan, existing, deadline)
  return { client, probe, released, batches }
}

test('175 inbox and one sent message use local reference matching without HEADER OR searches', async () => {
  const queries: string[] = []
  const { probe, released, batches } = fixture(async query => {
    assert.deepEqual(query, { uid: query.uid, since: inbox.since })
    queries.push(String(query.uid))
    return query.uid === '1:184' ? [184] : range(175)
  }, { 1: 'Message-ID: ' + root, 2: 'References: <prefix-root@example.com>', 184: '' })
  assert.equal(await probe([inbox, sent]), 'clear')
  assert.deepEqual(queries, ['1:2000', '1:184'])
  assert.deepEqual(batches.flat(), [...range(175), 184])
  assert.equal(batches.length, 19)
  assert.deepEqual(released, ['INBOX', 'Sent'])
})

test('an unimported message linked to the newly imported parent needs a history rescan', async () => {
  const { probe, released } = fixture(async () => [1, 2], {
    1: 'Message-ID: ' + root, 2: 'Message-ID: <child@example.com>\r\nIn-Reply-To: ' + root,
  })
  assert.equal(await probe(), 'rescan')
  assert.deepEqual(released, ['INBOX'])
})

test('UIDVALIDITY changes require a fresh scan and writable folders fail before searching', async () => {
  const { client, probe, released } = fixture(async () => assert.fail('unexpected search'))
  assert.equal(await probe([{ ...inbox, uidValidity: '8' }]), 'rescan')
  client.mailbox = { readOnly: false, uidValidity: BigInt(7) }
  await assert.rejects(probe(), { code: 'READ_ONLY_REQUIRED' })
  assert.deepEqual(released, ['INBOX', 'INBOX'])
})

test('an expired budget defers work and an unsuccessful window search never clears progress', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 100 })
  const { probe, released, batches } = fixture(async () => {
    t.mock.timers.tick(10)
    return Date.now() === 110 ? [1] : false
  })
  assert.equal(await probe([inbox], 110), 'deferred')
  await assert.rejects(probe(), { code: 'IMAP_SEARCH_FAILED' })
  assert.deepEqual(batches, [])
  assert.deepEqual(released, ['INBOX', 'INBOX'])
})

test('large windows use bounded remote header search and rescan on refusal or too many candidates', async () => {
  for (const result of [[1, 1, 2], false, range(201)] as const) {
    const { probe, released, batches } = fixture(async query => {
      if (!query.or) return range(1001)
      assert.deepEqual(query, { ...plan.queries[0], since: inbox.since, uid: '1:2000' })
      return result === false ? false : [...result]
    })
    const ok = result !== false && result.length <= 200
    assert.equal(await probe(), ok ? 'clear' : 'rescan')
    assert.deepEqual(batches, ok ? [[1, 2]] : [])
    assert.deepEqual(released, ['INBOX'])
  }
})

test('a stalled remote HEADER search closes the connection and requests a resumable rescan', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { client, probe, released } = fixture(async query => {
    if (!query.or) return range(1001)
    return new Promise<number[]>((_resolve, reject) => {
      client.close = () => reject(new Error('connection closed'))
    })
  })
  const pending = probe()
  await new Promise(resolve => setImmediate(resolve))
  t.mock.timers.tick(10_000)
  assert.equal(await pending, 'rescan')
  assert.deepEqual(released, ['INBOX'])
})
