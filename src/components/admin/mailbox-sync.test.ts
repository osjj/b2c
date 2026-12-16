import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { MailboxRequestError, MailboxResponseError, mailboxRequest, mailboxReadStateSchema } from './mailbox-client'
import { syncMailboxBatches } from './mailbox-sync'

const since = '2026-09-01'
const lastSyncedAt = '2026-12-16T01:43:00.000Z'
const batch = (hasMore: boolean, imported = 1, skipped = 2) =>
  Response.json({ success: true, reason: 'ok', data: { imported, skipped, hasMore, lastSyncedAt } })
const failure = (code: string, status = 503) =>
  Response.json({ success: false, reason: 'private provider detail', code }, { status })

function simulate(context: TestContext, ...responses: (Response | Error)[]) {
  const delays: number[] = []
  const progress: { notice: string; hasMore?: boolean }[] = []
  const requests: RequestInit[] = []
  context.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, '/api/admin/mailbox/sync')
    requests.push(options)
    const response = responses.shift()
    if (response instanceof Error) throw response
    assert.ok(response, 'unexpected additional request')
    return response
  })
  const run = () => syncMailboxBatches(since, new AbortController().signal, item => progress.push(item), async ms => { delays.push(ms) })
  return { run, progress, delays, requests }
}

test('ordinary sync stops on the first complete batch', async context => {
  const { run, progress, delays, requests } = simulate(context, batch(false))
  await run()
  assert.equal(requests.length, 1)
  assert.deepEqual(delays, [])
  assert.equal(progress.at(-1)?.hasMore, false)
  assert.match(progress.at(-1)?.notice || '', /新增 1 封，跳过 2 封。所选日期范围已同步完成/)
})

test('manual sync recovers from lost responses and an HTML gateway timeout, preserving date and CSRF header', async context => {
  const { run, progress, delays, requests } = simulate(context,
    new TypeError('private network detail'), new Response('<html>private gateway detail</html>', { status: 504 }), batch(false))
  await run()
  assert.deepEqual(delays, [2000, 6000])
  assert.equal(requests.length, 3)
  for (const request of requests) {
    assert.equal(request.method, 'POST')
    assert.equal(request.body, JSON.stringify({ since }))
    assert.equal(new Headers(request.headers).get('x-mailbox-request'), '1')
    assert.ok(request.signal)
  }
  assert.match(progress.at(-1)?.notice || '', /已恢复同步/)
  assert.match(JSON.stringify(progress), /HTTP 504/)
  assert.doesNotMatch(JSON.stringify(progress), /private|已同步完成/)
})

test('busy lease gets longer waits and three confirmed batches leave more work for the next click', async context => {
  const { run, progress, delays, requests } = simulate(context,
    failure('SYNC_IN_PROGRESS', 409), failure('SYNC_IN_PROGRESS', 409), batch(true), batch(true, 2), batch(true, 3))
  await run()
  assert.deepEqual(delays, [15000, 30000])
  assert.equal(requests.length, 5)
  assert.deepEqual(progress.flatMap(p => p.hasMore ?? []), [true, true, true])
  assert.match(progress.at(-1)?.notice || '', /已确认 3 批，新增 6 封，跳过 6 封。.*继续同步/)
  assert.doesNotMatch(JSON.stringify(progress), /private|已同步完成/)
})

test('a timed out request and an incomplete IMAP result resume on the same date', async context => {
  const { run, progress, delays, requests } = simulate(context,
    new DOMException('private timeout detail', 'TimeoutError'), failure('IMAP_INCOMPLETE_RESPONSE'), batch(false))
  await run()
  assert.deepEqual(delays, [2000, 6000])
  assert.equal(requests.length, 3)
  assert.ok(requests.every(request => request.body === JSON.stringify({ since })))
  assert.match(JSON.stringify(progress), /等待同步结果超时/)
  assert.match(JSON.stringify(progress), /邮件数据不完整/)
  assert.doesNotMatch(JSON.stringify(progress), /private/)
})

test('retry budget is shared across batches and an interrupted run reports confirmed progress only', async context => {
  const { run, progress, delays, requests } = simulate(context,
    failure('IMAP_CONNECTION_FAILED'), batch(true, 4), failure('SYNC_STORAGE_BUSY'), new Response('', { status: 524 }))
  await assert.rejects(run(), (error: unknown) => {
    assert.ok(error instanceof MailboxRequestError)
    assert.match(error.message, /已确认 1 批，新增 4 封，跳过 2 封。.*524.*继续同步/)
    assert.doesNotMatch(error.message, /private|已同步完成/)
    return true
  })
  assert.equal(requests.length, 4)
  assert.deepEqual(delays, [2000, 6000])
  assert.equal(progress.find(p => p.hasMore !== undefined)?.hasMore, true)
})

test('permanent failures, invalid results and unknown API errors are never retried or echoed', async context => {
  for (const response of [
    failure('IMAP_AUTH_FAILED'), failure('INVALID_MAILBOX_CONFIG'), failure('SYNC_LEASE_LOST', 409),
    failure('MESSAGE_TOO_LARGE', 413), failure('INVALID_MIME', 422), failure('OTHER', 503),
    failure('IMAP_SEARCH_FAILED', 400), Response.json({ code: 'IMAP_AUTH_FAILED' }, { status: 503 }),
    new Response('private login page', { status: 401 }), new Response('private access denied', { status: 403 }),
    new Response('private maintenance page'), batch(true, -1),
  ]) {
    const { run, delays, requests } = simulate(context, response)
    await assert.rejects(run(), (error: unknown) => {
      assert.ok(error instanceof MailboxRequestError)
      assert.doesNotMatch(error.message, /private|已同步完成|自动重试/)
      return true
    })
    assert.deepEqual(delays, [])
    assert.equal(requests.length, 1)
    context.mock.restoreAll()
  }
})

test('unmount interrupts pending delay and prevents the next request', async context => {
  const controller = new AbortController()
  const fetch = context.mock.method(globalThis, 'fetch', async () => failure('SYNC_TIME_BUDGET'))
  const run = syncMailboxBatches(since, controller.signal, ({ notice }) => {
    if (notice.includes('自动重试')) queueMicrotask(() => controller.abort())
  })
  await assert.rejects(run, { name: 'AbortError' })
  assert.equal(fetch.mock.callCount(), 1)
})

test('an aborted in-flight request cannot publish more progress or start a new batch', async context => {
  const controller = new AbortController()
  const fetch = context.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    controller.abort()
    assert.equal(init.signal?.aborted, true)
    return batch(true)
  })
  const progress: string[] = []
  await assert.rejects(syncMailboxBatches(since, controller.signal, ({ notice }) => progress.push(notice)), { name: 'AbortError' })
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(progress.length, 1)
})

test('invalid response pages do not classify a reply as a definite rejection or retry any other operation', async context => {
  const fetch = context.mock.method(globalThis, 'fetch', async () => new Response('private proxy error', { status: 403 }))
  for (const path of ['read', 'reply']) {
    await assert.rejects(mailboxRequest('/api/admin/mailbox/' + path, mailboxReadStateSchema, { method: 'POST' }), (error: unknown) => {
      assert.ok(error instanceof MailboxResponseError)
      assert.ok(!(error instanceof MailboxRequestError))
      assert.doesNotMatch(error.message, /private/)
      return true
    })
  }
  assert.equal(fetch.mock.callCount(), 2)
})
