import { z } from 'zod'
import { providerFailureDiagnosticsSchema, type ProviderFailureDiagnostics } from '@/lib/mailbox/provider-diagnostics'
import {
  mailboxMessageSchema,
  mailboxStatusSchema,
  mailboxThreadSchema,
  type MailboxAddress,
  type MailboxMessage,
} from '@/lib/mailbox/types'

export const mailboxListSchema = z.object({
  threads: z.array(mailboxThreadSchema),
  page: z.number(),
  totalPages: z.number(),
  total: z.number(),
  unreadTotal: z.number().int().nonnegative(),
  status: mailboxStatusSchema,
})

export const mailboxDetailSchema = z.object({
  messages: z.array(mailboxMessageSchema),
  ownAddresses: z.array(z.string()),
  defaultSender: z.string(),
  truncated: z.boolean(),
  total: z.number(),
  unread: z.boolean(),
  hasInbound: z.boolean(),
  readThrough: z.string(),
})

export const mailboxReadStateSchema = z.object({
  unread: z.boolean(),
  updatedCount: z.number().int().nonnegative().optional(),
})

export const mailboxSyncSchema = z.object({
  imported: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  hasMore: z.boolean(),
  lastSyncedAt: z.iso.datetime(),
})

export const mailboxReplyDraftSchema = z.object({
  parentId: z.string(), threadKey: z.string().optional(), mode: z.enum(['reply', 'replyAll']), to: z.string(), cc: z.string(),
  text: z.string(), html: z.string().optional(), includeQuote: z.boolean(), requestKey: z.string().uuid(),
  status: z.enum(['draft', 'sending', 'unknown', 'failed', 'sent']),
  notice: z.string(), attachmentNames: z.array(z.string()),
  errorCode: z.string().optional(), providerRequestId: z.string().optional(),
  diagnostics: providerFailureDiagnosticsSchema.optional().catch(undefined),
})

export const mailboxAttemptSchema = z.object({
  status: z.enum(['PENDING', 'SENT', 'FAILED', 'UNKNOWN']),
  message: mailboxMessageSchema.optional(), requestId: z.string().optional(),
  errorCode: z.string().optional(), reason: z.string().optional(),
  diagnostics: providerFailureDiagnosticsSchema.optional().catch(undefined),
})

export function mailboxFailedAttemptNotice(attempt: z.infer<typeof mailboxAttemptSchema>) {
  return attempt.reason?.trim() || '已确认此次发送失败，但服务端未提供具体原因。请先核对发信服务配置，再新建发送尝试。'
}

export type MailboxListData = z.infer<typeof mailboxListSchema>
export type MailboxDetailData = z.infer<typeof mailboxDetailSchema>

export class MailboxRequestError extends Error {
  constructor(
    message: string,
    public code?: string,
    public status?: number,
    public diagnostics?: ProviderFailureDiagnostics,
    public requestId?: string,
  ) {
    super(message)
    this.name = 'MailboxRequestError'
  }
}

// An HTTP error page is not an API rejection. In particular it cannot unlock a pending send.
export class MailboxResponseError extends Error {
  constructor(public readonly status: number, message = '服务器响应无法识别，请刷新后查看。') {
    super(message)
    this.name = 'MailboxResponseError'
  }
}

export async function mailboxRequest<T>(
  url: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.method && !['GET', 'HEAD'].includes(init.method.toUpperCase())) headers.set('X-Mailbox-Request', '1')
  const response = await fetch(url, { cache: 'no-store', ...init, headers })
  const body: unknown = await response.json().catch((error: unknown) => {
    if (error instanceof SyntaxError) throw new MailboxResponseError(response.status)
    throw error
  })
  const envelope = z.object({
    success: z.boolean(),
    reason: z.string(),
    code: z.string().optional(),
    requestId: z.string().optional().catch(undefined),
    diagnostics: providerFailureDiagnosticsSchema.optional().catch(undefined),
    data: z.unknown().optional(),
  }).safeParse(body)
  if (!envelope.success) {
    // A damaged API rejection may still contain an authorization or configuration error.
    // A status alone must not turn that rejection into a retryable gateway error.
    if (body && typeof body === 'object' && 'code' in body && typeof body.code === 'string') {
      throw new MailboxRequestError('服务器响应无法识别，请刷新后查看。')
    }
    throw new MailboxResponseError(response.status)
  }
  if (!response.ok || !envelope.data.success) {
    throw new MailboxRequestError(
      envelope.data.reason, envelope.data.code, response.status,
      envelope.data.diagnostics, envelope.data.requestId,
    )
  }
  const result = schema.safeParse(envelope.data.data)
  if (!result.success) throw new MailboxResponseError(response.status, '邮件数据格式不完整，请刷新后查看。')
  return result.data
}

export function mailboxErrorMessage(error: unknown) {
  return error instanceof MailboxRequestError || error instanceof MailboxResponseError ? error.message : '连接失败，请检查网络后重试。'
}

export function formatMailboxDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai',
  }).format(date)
}

export function formatMailboxSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export function formatMailboxAddress(address: MailboxAddress) {
  return address.name ? `${address.name} <${address.address}>` : address.address
}

export function replyRecipients(parent: MailboxMessage, ownAddresses: string[], mode: 'reply' | 'replyAll') {
  const excluded = new Set(ownAddresses.map((address) => address.toLowerCase()))
  const take = (addresses: MailboxAddress[]) => addresses.filter(({ address }) => {
    const normalized = address.toLowerCase()
    if (excluded.has(normalized) || /^srs[01][=+-]/i.test(normalized)) return false
    excluded.add(normalized)
    return true
  }).map(({ address }) => address)
  const primary = parent.replyTo.length ? parent.replyTo : [parent.from]
  const to = take(mode === 'replyAll' ? [...primary, ...parent.to] : primary)
  const cc = mode === 'replyAll' ? take(parent.cc) : []
  return { to: to.join(', '), cc: cc.join(', ') }
}
