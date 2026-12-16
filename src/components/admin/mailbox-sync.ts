import { MailboxRequestError, MailboxResponseError, mailboxRequest, mailboxSyncSchema } from './mailbox-client'

const MAX_BATCHES = 3
const REQUEST_TIMEOUT_MS = 90_000
const RETRY_DELAYS = [2_000, 6_000]
const BUSY_DELAYS = [15_000, 30_000]
const GATEWAY_ERRORS = new Set([502, 503, 504, 520, 521, 522, 523, 524])

const temporaryErrors = new Map([
  ['IMAP_CONNECTION_FAILED', '与 QQ 邮箱的连接中断。'],
  ['IMAP_SEARCH_FAILED', 'QQ 邮箱搜索未完成。'],
  ['IMAP_INCOMPLETE_RESPONSE', 'QQ 邮箱返回的邮件数据不完整。'],
  ['IMAP_SOURCE_MISSING', '未能下载完整邮件。'],
  ['SYNC_TIME_BUDGET', '本批同步超时。'],
  ['SYNC_STORAGE_BUSY', '邮件存储服务暂时繁忙。'],
])

const permanentErrors = new Map([
  ['IMAP_AUTH_FAILED', 'QQ 邮箱验证失败，请检查 IMAP 服务和授权码。'],
  ['MAILBOX_NOT_CONFIGURED', '请先配置 QQ 邮箱和 IMAP 授权码。'],
  ['INVALID_MAILBOX_CONFIG', '邮箱配置有误，请检查账号、服务器和同步文件夹。'],
  ['SENT_FOLDER_NOT_FOUND', '找不到已发送文件夹，请检查同步文件夹配置。'],
  ['READ_ONLY_REQUIRED', '无法以只读方式打开邮箱，已停止同步。'],
  ['MESSAGE_TOO_LARGE', '有邮件超过 25 MiB 限制，同步已在该邮件前停止。'],
  ['INVALID_MIME', '有邮件无法解析，同步已在该邮件前停止。'],
  ['INVALID_HISTORY_DATE', '请在「邮箱连接」中检查同步开始日期。'],
  ['SYNC_LEASE_LOST', '本次同步任务已失效，请稍后按原日期继续同步。'],
])

function syncFailure(error: unknown): { message: string; delays?: number[] } {
  if (error instanceof MailboxRequestError || error instanceof MailboxResponseError) {
    if (error.status === 401) return { message: '登录已失效，请重新登录后台。' }
    if (error.status === 403) return { message: '同步请求被拒绝，请检查管理员权限并刷新页面。' }
    if (error instanceof MailboxResponseError) {
      if (GATEWAY_ERRORS.has(error.status)) return { message: `同步网关暂时不可用（HTTP ${error.status}）。`, delays: RETRY_DELAYS }
      return { message: `无法确认同步结果（HTTP ${error.status}），请刷新列表后检查进度。` }
    }
    const code = error.code || ''
    if (code === 'SYNC_IN_PROGRESS' && error.status === 409) return { message: '已有同步任务正在运行。', delays: BUSY_DELAYS }
    const message = temporaryErrors.get(code)
    if (message && error.status && error.status >= 500) return { message, delays: RETRY_DELAYS }
    return { message: permanentErrors.get(code) || '同步未完成，请检查邮箱配置和服务器状态。' }
  }
  if (error instanceof Error && error.name === 'TimeoutError') return { message: '等待同步结果超时。', delays: RETRY_DELAYS }
  if (error instanceof TypeError) return { message: '同步请求的网络连接中断。', delays: RETRY_DELAYS }
  return { message: '无法确认同步结果，请刷新列表后检查进度。' }
}

function waitForRetry(ms: number, signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    function abort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    signal.addEventListener('abort', abort, { once: true })
  })
}

async function requestBatch(since: string, signal: AbortSignal) {
  const request = new AbortController()
  const cancel = () => request.abort(signal.reason)
  signal.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(() => request.abort(new DOMException('Sync timed out', 'TimeoutError')), REQUEST_TIMEOUT_MS)
  try {
    return await mailboxRequest('/api/admin/mailbox/sync', mailboxSyncSchema, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ since }),
      signal: request.signal,
    })
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
  }
}

// Only this endpoint can resume from durable checkpoints. Never retry arbitrary mailbox POSTs.
export async function syncMailboxBatches(
  since: string,
  signal: AbortSignal,
  onProgress: (progress: { notice: string; hasMore?: boolean }) => void,
  wait = waitForRetry,
) {
  let retries = 0
  let batches = 0
  let imported = 0
  let skipped = 0
  const summary = () => batches ? `已确认 ${batches} 批，新增 ${imported} 封，跳过 ${skipped} 封。` : ''
  signal.throwIfAborted()
  onProgress({ notice: '正在同步第 1 批…' })
  while (batches < MAX_BATCHES) {
    signal.throwIfAborted()
    let result
    try {
      result = await requestBatch(since, signal)
    } catch (error) {
      signal.throwIfAborted()
      const { message, delays } = syncFailure(error)
      const delay = delays?.[retries]
      if (!delay) {
        const next = delays ? '自动重试后仍未完成，请稍后按原日期继续同步。' : ''
        throw new MailboxRequestError(`${summary()}${message}${next}`)
      }
      retries++
      onProgress({ notice: `${summary()}${message}${delay / 1000} 秒后自动重试（${retries}/${RETRY_DELAYS.length}）。` })
      await wait(delay, signal)
      signal.throwIfAborted()
      onProgress({ notice: `${summary()}正在重试第 ${batches + 1} 批…` })
      continue
    }
    signal.throwIfAborted()
    batches++
    imported += result.imported
    skipped += result.skipped
    if (!result.hasMore) {
      const message = retries ? '已恢复同步，统计仅含已确认的批次，请以邮件列表为准。' : '所选日期范围已同步完成。'
      onProgress({ notice: summary() + message, hasMore: false })
      return
    }
    const next = batches < MAX_BATCHES ? `正在同步第 ${batches + 1} 批…` : '仍有邮件待检查，请点击「继续同步」。'
    onProgress({ notice: summary() + next, hasMore: true })
  }
}
