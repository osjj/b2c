import assert from 'node:assert/strict'
import test from 'node:test'
import type { FetchMessageObject } from 'imapflow'
import { createMailboxHeaderReader } from './sync-headers'

const message = (uid: number): FetchMessageObject => ({
  uid, seq: uid + 1, headers: Buffer.from('header-' + uid), size: uid * 100, internalDate: new Date('2026-01-01'),
})

test('single UID fetch requests only headers and metadata, and treats false as expunged', async () => {
  const read = createMailboxHeaderReader({
    fetchAll: async () => assert.fail('unexpected bulk fetch'),
    fetchOne: async (uid, query, options) => {
      assert.deepEqual(options, { uid: true })
      assert.deepEqual(Object.keys(query).sort(), ['headers', 'internalDate', 'size'])
      assert.ok(Array.isArray(query.headers) && query.headers.includes('MESSAGE-ID'))
      return uid === 1 ? message(1) : false
    },
  })
  assert.equal((await read(1, [1]))?.size, 100)
  assert.equal(await read(2, [2]), null)
})

test('reference checks request only linkage fields and accept messages with no IDs', async () => {
  const expected = { headers: ['MESSAGE-ID', 'REFERENCES', 'IN-REPLY-TO'], size: true, internalDate: true }
  const read = createMailboxHeaderReader({
    fetchAll: async (_uids, query) => {
      assert.deepEqual(query, expected)
      return [{ ...message(1), headers: Buffer.alloc(0) }]
    },
    fetchOne: async (uid, query) => {
      assert.deepEqual(query, expected)
      assert.equal(uid, 2)
      return { ...message(2), headers: Buffer.alloc(0) }
    },
  }, 'references')
  assert.equal((await read(1, [1, 2]))?.headers.length, 0)
  assert.equal((await read(2, [2]))?.headers.length, 0)
})

test('bulk reads group at most ten requested UIDs and ignore order and unsolicited messages', async () => {
  const calls: number[][] = []
  const read = createMailboxHeaderReader({
    fetchAll: async (uids, query, options) => {
      assert.ok(Array.isArray(uids))
      assert.deepEqual(options, { uid: true })
      assert.deepEqual(Object.keys(query).sort(), ['headers', 'internalDate', 'size'])
      calls.push(uids)
      const rows = uids.map(message).reverse()
      if (calls.length === 1) rows.push({ ...message(22), size: 1 })
      return rows
    },
    fetchOne: async () => assert.fail('unexpected single fetch'),
  })
  const ids = Array.from({ length: 12 }, (_, i) => (i + 1) * 2)
  for (const [index, uid] of ids.entries()) {
    assert.equal((await read(uid, ids.slice(index)))?.size, uid * 100)
  }
  assert.deepEqual(calls, [ids.slice(0, 10), ids.slice(10)])
})

test('missing, incomplete and split rows are confirmed one UID at a time without losing cached neighbors', async () => {
  const calls: number[] = []
  const read = createMailboxHeaderReader({
    fetchAll: async () => [message(1), { ...message(3), size: undefined }, { uid: 4, seq: 5, size: 400 },
      { uid: 4, seq: 5, headers: Buffer.from('header-4') }, message(5)],
    fetchOne: async uid => { calls.push(Number(uid)); return uid === 2 ? false : message(Number(uid)) },
  })
  const ids = [1, 2, 3, 4, 5]
  for (const [index, uid] of ids.entries()) {
    const result = await read(uid, ids.slice(index))
    assert.equal(result?.size, uid === 2 ? undefined : uid * 100)
  }
  assert.deepEqual(calls, [2, 3, 4])
})

test('mismatched and incomplete single UID results fail without skipping the message', async () => {
  for (const row of [message(3), { ...message(2), headers: undefined }, { ...message(2), size: NaN }]) {
    const read = createMailboxHeaderReader({ fetchAll: async () => [], fetchOne: async () => row })
    await assert.rejects(read(2, [2, 3]), { code: 'IMAP_INCOMPLETE_RESPONSE', status: 503 })
  }
})

test('invalid UID ranges cannot reach a FETCH command', async () => {
  const read = createMailboxHeaderReader({
    fetchAll: async () => assert.fail('invalid UID range'),
    fetchOne: async () => assert.fail('invalid UID'),
  })
  await assert.rejects(read(0, [0]), { code: 'IMAP_INCOMPLETE_RESPONSE' })
  await assert.rejects(read(1, [1, 2 ** 32]), { code: 'IMAP_INCOMPLETE_RESPONSE' })
})

test('bulk and single UID exceptions propagate to the sync retry policy', async () => {
  const error = Object.assign(new Error('timeout'), { code: 'ETIMEOUT' })
  const read = createMailboxHeaderReader({
    fetchAll: async () => { throw error },
    fetchOne: async () => { throw error },
  })
  await assert.rejects(read(1, [1, 2]), error)
  await assert.rejects(read(1, [1]), error)
})
