// Isolated UI fixture server. Never loads env, DB, IMAP or any sending service.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { build, context } from 'esbuild'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
import { createRequire } from 'node:module'
import MailComposer from 'nodemailer/lib/mail-composer/index.js'
import sharp from 'sharp'
import { jsPDF } from 'jspdf'
import { z } from 'zod'

await build({ stdin: { contents: "export { readRichMailboxContent } from './src/lib/mailbox/rich-content'; export { buildReplyBodies } from './src/lib/mailbox/reply-body'; export { inlineSignatureLogo, MAIL_SIGNATURE_LOGO } from './src/lib/mailbox/signature'", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'cjs', packages: 'external', outfile: 'outputs/mailbox/rich-content-fixture.cjs' })
const { readRichMailboxContent, buildReplyBodies, inlineSignatureLogo, MAIL_SIGNATURE_LOGO } = createRequire(import.meta.url)('../outputs/mailbox/rich-content-fixture.cjs')
const demoImage = await sharp(Buffer.from('<svg width="160" height="96" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="96" fill="#e8f1fa"/><rect x="28" y="23" width="104" height="54" rx="5" fill="#d29b5c"/><path d="M28 23L80 9L132 23L80 38Z" fill="#eccb9c"/><path d="M80 38V77" stroke="#946533" stroke-width="3"/></svg>')).png().toBuffer()
const richFixtureMime = await new MailComposer({
  from: 'buyer@example.com', to: 'sales@laifappe.com', subject: 'Packing details — fixture only',
  html: '<html><head><style>body{font-family:Arial;color:#25324b}.heading{color:#ffffff;background-color:#173b67;padding:18px;font-size:22px}.note{color:#8c4510;background-color:#fff2cd;padding:12px}.details td{padding:10px;border:1px solid #d5dfeb}</style></head><body><table width="600" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr><td class="heading">Shipment collection</td></tr><tr><td style="padding:18px;background-color:#f5f8fc"><img src="cid:packing-image" width="160" height="96" alt="Packing illustration"><p>Hello,</p><p>Please confirm the collection date and the packing details.</p><table class="details" style="border-collapse:collapse;width:100%"><tr><td><strong>Reference</strong></td><td>Sample shipment</td></tr><tr><td><strong>Documents</strong></td><td style="color:#16734b">Packing list attached</td></tr></table><p class="note"><strong>Please send photos before collection.</strong></p><a href="https://example.com/packing" style="color:#1856a2">View packing reference</a><p>Thank you,<br>Sample Buyer</p><img src="https://example.invalid/external.png" width="24" height="24" alt="External image"></td></tr></table></body></html>',
  attachments: [{ filename: 'packing.png', content: demoImage, cid: 'packing-image', contentType: 'image/png' }],
}).compile().build()
const richFixture = await readRichMailboxContent(richFixtureMime)
const presentation = new Map([['fixture-inbound-2', richFixture]])
const unreadMessages = new Set(['fixture-inbound-1', 'fixture-inbound-2'])

const messages = [{
  id: 'fixture-inbound-1', threadKey: 'fixture-thread-1', direction: 'INBOUND', messageId: '<one@buyer.example>',
  from: { address: 'buyer@example.com', name: 'Sample Buyer' }, replyTo: [{ address: 'logistics@example.com' }],
  to: [{ address: 'sales@laifappe.com' }, { address: 'external@example.com' }],
  cc: [{ address: 'team@example.com' }, { address: 'fixture@qq.com' }, { address: 'srs0=forward@laifappe.com' }],
  subject: 'Shipment collection — fixture only', textBody: 'Please confirm the collection date.\n\n<img src="https://example.invalid/pixel" onerror="alert(1)">\nUntrusted HTML stays plain text.',
  sentAt: '2026-10-14T00:23:00.000Z', attachments: [{ index: 0, filename: 'packing-list.pdf', contentType: 'application/pdf', size: 1024 }],
}, {
  id: 'fixture-inbound-2', threadKey: 'fixture-thread-2', direction: 'INBOUND', messageId: '<two@buyer.example>',
  from: { address: 'other@example.com', name: 'Other Buyer' }, replyTo: [], to: [{ address: 'sales@laifappe.com' }], cc: [],
  subject: 'Second conversation — fixture only', textBody: 'Hello,\n\nPlease confirm the collection date and the attached packing details.\n\nReference: https://example.com/documents/packing-details?reference=fixture-only-long-reference-for-email-wrapping-check-123456789012345678901234567890\n\nThank you,\nSample Buyer\n\n> Previous message\n> Please keep these items in the same shipment.', sentAt: '2026-10-13T00:00:00.000Z', attachments: [],
}]
const ownAddresses = ['sales@laifappe.com', 'fixture@qq.com']
const status = { configured: true, smtpConfigured: true, account: 'fixture@qq.com', aliases: ['sales@laifappe.com'], ownAddresses, defaultSender: 'sales@laifappe.com', lastSyncedAt: null, syncSince: '2026-07-16' }
const attempts = new Map()
const sentHistory = messages.map((message, index) => ({
  id: `fixture-history-${index + 1}`,
  sender: status.defaultSender, recipients: [message.from.address], cc: [], subject: `Re: ${message.subject}`,
  messageMode: 'html', textBody: 'The packing details are ready for review.',
  htmlBody: '<p>The packing details are ready for review.</p>', previewText: 'The packing details are ready for review.',
  attachments: [], sentBy: 'Fixture Admin', createdAt: index === 0 ? message.sentAt : '2026-10-10T08:00:00.000Z',
}))
const earlierMessage = messages[1]
const historicalReply = {
  ...earlierMessage, id: 'fixture-archived-reply', messageId: '<reply@sales.example>', direction: 'OUTBOUND',
  from: { address: status.defaultSender }, to: [earlierMessage.from], cc: [{ address: 'dispatch@example.com' }],
  subject: 'Re: Second conversation — fixture only', textBody: 'The requested samples are ready to ship.',
  sentAt: '2026-10-12T15:00:00.000Z',
}
messages.unshift({
  ...earlierMessage,
  id: 'fixture-earlier-outbound', messageId: '<earlier@sales.example>', direction: 'OUTBOUND',
  from: { address: status.defaultSender }, to: [earlierMessage.from], sentAt: '2026-10-12T10:00:00.000Z',
  textBody: 'Please let us know when the sample shipment will be ready for collection.',
}, historicalReply)
attempts.set('fixture-historical-accepted', { status: 'SENT', message: historicalReply })
messages.unshift({
  ...historicalReply, id: 'fixture-synced-archive', threadKey: 'fixture-thread-3', messageId: '<archive@sales.example>',
  subject: 'Archived sample dispatch — fixture only', textBody: 'The original packing list was sent with the samples.',
  sentAt: '2026-10-09T11:00:00.000Z', cc: [],
})
const packingList = new jsPDF()
packingList.text('Sample packing list - fixture only', 20, 20)
const packingBytes = Buffer.from(packingList.output('arraybuffer'))
const files = new Map([['/api/admin/mailbox/messages/fixture-inbound-1/attachments/0', {
  bytes: packingBytes, filename: 'packing-list.pdf', mimetype: 'application/pdf',
}]])
messages.find(message => message.id === 'fixture-inbound-1').attachments[0].size = packingBytes.length

// The real components use App Router hooks. This fixture has no Next server, so
// publish browser history changes and map refresh to reloading the fake records.
const navigation = `
  import { useMemo, useSyncExternalStore } from 'react'
  for (const key of ['pushState', 'replaceState']) {
    const original = history[key].bind(history)
    history[key] = (...args) => { original(...args); dispatchEvent(new Event('locationchange')) }
  }
  const subscribe = (notify) => {
    addEventListener('popstate', notify)
    addEventListener('locationchange', notify)
    return () => { removeEventListener('popstate', notify); removeEventListener('locationchange', notify) }
  }
  export function useSearchParams() {
    const query = useSyncExternalStore(subscribe, () => location.search)
    return useMemo(() => new URLSearchParams(query), [query])
  }
  export function usePathname() { return useSyncExternalStore(subscribe, () => location.pathname) }
  const router = {
    refresh: () => dispatchEvent(new Event('fixturerefresh')),
    push: (url) => history.pushState(null, '', url),
    replace: (url) => history.replaceState(null, '', url),
  }
  export const useRouter = () => router
`

const client = await context({ stdin: {
  contents: `
    import React from 'react'
    import { createRoot } from 'react-dom/client'
    import { Toaster } from 'sonner'
    import { EmailAdminPanel } from './src/components/admin/email-admin-panel'
    import { Sidebar } from './src/components/admin/sidebar'

    function Fixture() {
      return <div className="flex min-h-screen w-full bg-muted/30">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex h-16 items-center border-b bg-card px-6 text-xs text-muted-foreground">
            本地模拟邮箱 · 所有发送操作仅记录在本次预览
          </header>
          <main className="min-w-0 flex-1 p-6"><EmailAdminPanel defaultSender={${JSON.stringify(status.defaultSender)}} smtpConfigured /></main>
        </div><Toaster />
      </div>
    }
    createRoot(document.getElementById('root')).render(<Fixture />)
  `,
  resolveDir: process.cwd(), loader: 'tsx',
}, bundle: true, write: false, platform: 'browser', jsx: 'automatic', define: { 'process.env': '{}', 'process.env.NODE_ENV': '"development"' }, tsconfig: 'tsconfig.json',
  plugins: [{
    name: 'fixture-next-navigation',
    setup(plugin) {
      plugin.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: 'navigation', namespace: 'fixture' }))
      plugin.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: navigation, resolveDir: process.cwd() }))
    },
  }],
})

function paginate(items, requestedPage, limit) {
  const totalPages = Math.max(1, Math.ceil(items.length / limit))
  const page = Math.min(totalPages, Math.max(1, Number.parseInt(requestedPage, 10) || 1))
  return { items: items.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: items.length, totalPages } }
}

function sentHistoryPage(params) {
  const replyIds = new Set([...attempts.values()].filter(attempt => attempt.status === 'SENT').map(attempt => attempt.message.id))
  const rows = [
    ...sentHistory.map(manual => ({
      id: manual.id, source: 'manual', sentAt: manual.createdAt, sender: manual.sender, to: manual.recipients, cc: manual.cc,
      subject: manual.subject, previewText: manual.previewText, attachmentCount: manual.attachments.length, manual,
    })),
    ...messages.filter(message => message.direction === 'OUTBOUND').map(message => ({
      id: message.id, source: replyIds.has(message.id) ? 'reply' : 'synced', sentAt: message.sentAt, sender: message.from.address,
      to: message.to.map(({ address }) => address), cc: message.cc.map(({ address }) => address), subject: message.subject,
      previewText: message.textBody.slice(0, 240), attachmentCount: message.attachments.length, threadKey: message.threadKey,
    })),
  ]
  const query = (params.get('q') || '').trim().toLowerCase()
  const source = params.get('source') || 'all'
  const matches = rows.filter(row =>
    (source === 'all' || row.source === source)
    && (!query || row.subject.toLowerCase().includes(query) || [...row.to, ...row.cc].some(address => address.toLowerCase().includes(query)))
  )
  const origin = row => row.source === 'manual' ? 'manual' : 'mailbox'
  matches.sort((a, b) => b.sentAt.localeCompare(a.sentAt) || origin(a).localeCompare(origin(b)) || a.id.localeCompare(b.id))
  const { items, pagination } = paginate(matches, params.get('page'), 3)
  return { items, page: pagination.page, pageSize: pagination.limit, total: pagination.total }
}

function listThreads(search) {
  const groups = new Map()
  for (const message of messages) {
    const group = groups.get(message.threadKey) || []
    group.push(message)
    groups.set(message.threadKey, group)
  }
  const query = search.trim().toLowerCase()
  const threads = []
  for (const [threadKey, items] of groups) {
    if (!items.some(item => [
      item.subject,
      item.from.address,
      item.from.name || '',
      item.textBody,
      ...item.to.flatMap(r => [r.address, r.name || '']),
      ...item.cc.flatMap(r => [r.address, r.name || '']),
      ...item.attachments.map(a => a.filename),
    ].some(field => field.toLowerCase().includes(query)))) continue
    const latest = items.at(-1)
    threads.push({ threadKey, subject: latest.subject, preview: latest.textBody.replace(/\s+/g, ' ').slice(0, 200),
      latestAt: latest.sentAt, messageCount: items.length, participants: [...new Set(items.map(item => item.from.address))],
      unread: items.some(item => unreadMessages.has(item.id)), hasInbound: items.some(item => item.direction === 'INBOUND'),
      latestDirection: latest.direction, hasAttachments: items.some(item => item.attachments.length > 0) })
  }
  return threads.sort((first, second) => second.latestAt.localeCompare(first.latestAt))
}

async function requestBody(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  return new Response(Buffer.concat(chunks), { headers: { 'content-type': request.headers['content-type'] } })
}
const recipientsOf = value => [...new Set(String(value || '').split(/[,;\n]/).map(address => address.trim().toLowerCase()).filter(Boolean))]
const emailAddress = z.email()
const json = (response, data, code = 200) => { response.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); response.end(JSON.stringify(data)) }
async function handleRequest(request, response) {
  const url = new URL(request.url, 'http://127.0.0.1:3127')
  if (url.pathname === '/bundle.js') {
    const bundle = await client.rebuild()
    response.setHeader('Content-Type', 'text/javascript')
    return response.end(bundle.outputFiles[0].contents)
  }
  if (url.pathname === '/style.css') {
    const css = await postcss([tailwind()]).process(await readFile('src/app/globals.css', 'utf8'), { from: 'src/app/globals.css' })
    response.setHeader('Content-Type', 'text/css')
    return response.end(css.css)
  }
  if (url.pathname === '/api/admin/email/history') {
    return json(response, { success: true, reason: 'Fixture sent history', data: sentHistoryPage(url.searchParams) })
  }
  const attachment = files.get(url.pathname)
  if (attachment) {
    response.writeHead(200, { 'Content-Type': attachment.mimetype, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(attachment.filename)}` })
    return response.end(attachment.bytes)
  }
  if (url.pathname === '/api/admin/email/check-history' && request.method === 'POST') {
    const body = await (await requestBody(request)).json()
    const replyIds = new Set([...attempts.values()].filter(attempt => attempt.status === 'SENT').map(attempt => attempt.message.id))
    const results = recipientsOf(body.recipients).map(email => {
      const manualMatches = sentHistory
        .filter(item => item.recipients.includes(email) || item.cc.includes(email))
        .map(({ id, subject, sentBy, createdAt }) => ({ id, subject, sentBy, createdAt, source: 'manual' }))
      const mailboxMatches = messages
        .filter(item => item.direction === 'OUTBOUND' && [...item.to, ...item.cc].some(r => r.address.toLowerCase() === email))
        .map(item => ({ id: item.id, subject: item.subject, sentBy: item.from.address, createdAt: item.sentAt, source: replyIds.has(item.id) ? 'reply' : 'synced' }))
      const matches = [...manualMatches, ...mailboxMatches].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      const latest = matches[0]
      return { email, sentCount: matches.length, latestSubject: latest?.subject, latestSentAt: latest?.createdAt, latestSource: latest?.source,
        recentItems: matches.slice(0, 3) }
    })
    const sentBefore = results.filter(item => item.sentCount > 0).length
    return json(response, { success: true, results, summary: { total: results.length, sentBefore, newRecipients: results.length - sentBefore } })
  }
  if (url.pathname === '/api/admin/email/send' && request.method === 'POST') {
    const form = await (await requestBody(request)).formData()
    const recipients = recipientsOf(form.get('to'))
    const copyRecipients = recipientsOf(form.get('cc'))
    if (copyRecipients.some(address => !emailAddress.safeParse(address).success)) {
      return json(response, { errors: { cc: ['一个或多个抄送邮箱地址格式不正确。'] } }, 400)
    }
    const cc = copyRecipients.filter(address => !recipients.includes(address))
    const subject = String(form.get('subject') || '').trim()
    const messageMode = form.get('messageMode')
    const editorContent = messageMode === 'editorjs' ? JSON.parse(String(form.get('editorContent') || 'null')) : undefined
    const htmlBody = messageMode === 'html' ? String(form.get('htmlContent') || '') : undefined
    const textBody = htmlBody?.replace(/<[^>]*>/g, ' ').trim() || editorContent?.blocks.map(block => block.data.text || '').join('\n') || ''
    if (!recipients.length || !subject || !textBody) return json(response, { success: false, error: '请填写收件人、主题和正文。' }, 400)
    const id = `fixture-history-${sentHistory.length + 1}`
    const attachments = await Promise.all(form.getAll('attachments').map(async (file, index) => {
      const fileId = id + '-' + index
      files.set('/api/admin/email/attachments/' + fileId + '/download', {
        bytes: Buffer.from(await file.arrayBuffer()), filename: file.name, mimetype: file.type || 'application/octet-stream',
      })
      return { id: fileId, filename: file.name, mimetype: file.type, size: file.size, canDownload: true }
    }))
    sentHistory.unshift({ id, sender: String(form.get('sender')), recipients, cc, subject, messageMode, editorContent, htmlBody,
      textBody, previewText: textBody.slice(0, 240), attachments, sentBy: 'Fixture Admin', createdAt: new Date().toISOString() })
    return json(response, { success: true, message: '已保存本地模拟发送记录。', requestId: id })
  }
  if (url.pathname.endsWith('/content') && url.pathname.startsWith('/api/admin/mailbox/messages/')) {
    const content = presentation.get(decodeURIComponent(url.pathname.split('/').at(-2)))
    return json(response, { success: true, reason: 'Fixture original content', data: {
      html: content?.previewHtml || null, hasRemoteImages: content?.hasRemoteImages || false,
      omittedImages: content?.omittedImages || 0, inlineImageCount: content?.inlineImages.length || 0,
    } })
  }
  if (url.pathname === '/api/admin/mailbox') {
    const threads = listThreads(url.searchParams.get('search') || '')
    const unreadTotal = listThreads('').filter(thread => thread.unread).length
    const filtered = url.searchParams.get('unread') === '1' ? threads.filter(thread => thread.unread) : threads
    const { items, pagination } = paginate(filtered, url.searchParams.get('page'), 25)
    return json(response, { success: true, reason: 'Fixture list', data: { threads: items, ...pagination, unreadTotal, status } })
  }
  if (url.pathname.startsWith('/api/admin/mailbox/threads/')) {
    const selected = messages.filter(message => message.threadKey === decodeURIComponent(url.pathname.split('/').at(-1)))
    const target = url.searchParams.get('message')
    if (!selected.length || (target && !selected.some(message => message.id === target))) {
      return json(response, { success: false, reason: '模拟邮箱中找不到指定的邮件。' }, 404)
    }
    return json(response, { success: true, reason: 'Fixture thread', data: {
      messages: selected, ownAddresses, defaultSender: status.defaultSender, total: selected.length, truncated: false,
      unread: selected.some(message => unreadMessages.has(message.id)), hasInbound: selected.some(message => message.direction === 'INBOUND'), readThrough: String(messages.length),
    } })
  }
  if (url.pathname === '/api/admin/mailbox/read' && request.method === 'POST') {
    const payload = await (await requestBody(request)).json()
    if (payload.markAllRead) {
      const updatedCount = unreadMessages.size
      unreadMessages.clear()
      return json(response, { success: true, reason: 'All fixture conversations marked as read', data: { unread: false, updatedCount } })
    }
    const { threadKey, isRead, readThrough } = payload
    const incoming = messages.filter(message => message.threadKey === threadKey && message.direction === 'INBOUND')
    if (!incoming.length) return json(response, { success: false, reason: '该会话没有来信。' }, 422)
    if (isRead) {
      for (const item of messages.slice(0, readThrough ? Number(readThrough) : messages.length)) {
        if (item.threadKey === threadKey) unreadMessages.delete(item.id)
      }
    } else unreadMessages.add(incoming.at(-1).id)
    return json(response, { success: true, reason: 'Fixture read state saved', data: { unread: incoming.some(item => unreadMessages.has(item.id)) } })
  }
  if (url.pathname === '/api/admin/mailbox/sync') {
    status.lastSyncedAt = new Date().toISOString()
    return json(response, { success: true, reason: 'Fixture sync', data: { imported: 0, skipped: 0, hasMore: false, lastSyncedAt: status.lastSyncedAt } })
  }
  if (url.pathname === '/api/admin/mailbox/reply') {
    if (request.method === 'GET') return json(response, { success: true, reason: 'Fixture status', data: attempts.get(url.searchParams.get('requestKey')) || { status: 'UNKNOWN' } })
    const form = await (await requestBody(request)).formData()
    const key = form.get('requestKey'); const parent = messages.find(message => message.id === form.get('parentId'))
    if (String(form.get('text')).includes('[invalid-parameters]')) {
      const reason = 'SMTP2GO 拒绝了邮件参数。请按参数校验详情检查后，新建发送尝试。'
      const requestId = 'fixture-provider-parameter-request-001'
      const diagnostics = { httpStatus: 400, validationErrors: [
        { field: 'sender', reason: 'invalid_email' },
        { field: 'attachments[0].fileblob', reason: 'invalid_base64' },
        { field: 'custom_headers[0].value', reason: 'too_long', limit: 998 },
      ] }
      attempts.set(key, { status: 'FAILED', errorCode: 'PROVIDER_INVALID_REQUEST', reason, requestId, diagnostics })
      return json(response, { success: false, code: 'PROVIDER_REJECTED', reason, requestId, diagnostics }, 502)
    }
    if (String(form.get('text')).includes('[denied]')) {
      const reason = 'SMTP2GO 密钥没有此发信接口的调用权限。请更新服务器代码或检查密钥权限后再试。'
      attempts.set(key, { status: 'FAILED', errorCode: 'PROVIDER_PERMISSION_DENIED', reason, requestId: 'fixture-provider-request-001' })
      return json(response, { success: false, code: 'PROVIDER_REJECTED', reason }, 502)
    }
    if (String(form.get('text')).includes('[unknown]')) { attempts.set(key, { status: 'UNKNOWN' }); return json(response, { success: false, code: 'DELIVERY_UNKNOWN', reason: 'Simulated ambiguous result' }, 502) }
    attempts.set(key, { status: 'PENDING' })
    if (String(form.get('text')).includes('[delay]')) await new Promise(resolve => setTimeout(resolve, 15000))
    const recipients = field => String(form.get(field) || '').split(/[,;\n]/).map(address => address.trim()).filter(Boolean).map(address => ({ address }))
    const id = 'fixture-outbound-' + key
    const attachments = await Promise.all(form.getAll('attachments').map(async (file, index) => {
      files.set('/api/admin/mailbox/messages/' + id + '/attachments/' + index, {
        bytes: Buffer.from(await file.arrayBuffer()), filename: file.name, mimetype: file.type || 'application/octet-stream',
      })
      return { index, filename: file.name, contentType: file.type, size: file.size }
    }))
    const original = presentation.get(parent.id)
    const includeQuote = form.get('includeQuote') === 'true'
    const draftHtml = String(form.get('html') || '')
    const html = inlineSignatureLogo(draftHtml)
    const inlineFiles = includeQuote && original ? original.inlineImages.map(image => ({ filename: image.filename, cid: image.cid, content: image.buffer, contentType: image.contentType })) : []
    if (html !== draftHtml) inlineFiles.push({ filename: MAIL_SIGNATURE_LOGO.cid, cid: MAIL_SIGNATURE_LOGO.cid, content: Buffer.from(MAIL_SIGNATURE_LOGO.base64, 'base64'), contentType: 'image/png' })
    const bodies = buildReplyBodies({ text: form.get('text'), html, includeQuote }, parent, { quotedHtml: original?.html })
    const raw = await new MailComposer({
      html: bodies.htmlBody, text: bodies.textBody,
      attachments: inlineFiles,
    }).compile().build()
    presentation.set(id, await readRichMailboxContent(raw))
    const message = { ...parent, id, messageId: `<${id}@example.com>`, direction: 'OUTBOUND', from: { address: status.defaultSender }, replyTo: [], to: recipients('to'), cc: recipients('cc'), textBody: bodies.textBody, attachments, sentAt: new Date().toISOString() }
    messages.push(message); attempts.set(key, { status: 'SENT', message })
    return json(response, { success: true, reason: 'Fixture accepted; nothing sent', data: { message } })
  }
  if (url.pathname.startsWith('/api/')) return json(response, { success: false, reason: 'Fixture only' }, 404)
  response.setHeader('Content-Type', 'text/html; charset=utf-8')
  response.setHeader('Content-Security-Policy', "connect-src 'self'; img-src 'self' data: blob:; form-action 'self'")
  response.end('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mailbox UI fixture</title><link rel="stylesheet" href="/style.css"></head><body style="font-family:Arial,sans-serif"><div id="root"></div><script src="/bundle.js"></script></body></html>')
}
const server = createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    console.error(error)
    json(response, { success: false, reason: 'Local fixture failed' }, 500)
  })
})
server.listen(3127, '127.0.0.1', () => process.stdout.write('Mailbox UI fixture listening on http://127.0.0.1:3127 — no external mail services.\n'))
