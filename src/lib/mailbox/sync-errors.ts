import { MailboxError } from './errors'

const connectionErrors = new Set([
  'NoConnection', 'EConnectionClosed', 'ClosedAfterConnectTLS', 'ClosedAfterConnectText',
  'CONNECT_TIMEOUT', 'GREETING_TIMEOUT', 'ETIMEOUT', 'ETIMEDOUT',
  'ECONNRESET', 'ECONNABORTED', 'EPIPE', 'EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH',
])
const storageErrors = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2034', 'P2037'])

/** Translate only known temporary failures into retryable codes. Never copy raw provider text. */
export function mailboxSyncError(error: unknown): MailboxError {
  if (error instanceof MailboxError) return error
  if (error && typeof error === 'object') {
    if (('authenticationFailed' in error && error.authenticationFailed === true)
      || ('serverResponseCode' in error && error.serverResponseCode === 'AUTHENTICATIONFAILED')) {
      return new MailboxError('IMAP_AUTH_FAILED', 'The mailbox rejected authentication. Check the IMAP authorization code.', 503)
    }
    const code = 'code' in error ? error.code : 'errorCode' in error ? error.errorCode : null
    if (typeof code === 'string' && storageErrors.has(code)) {
      return new MailboxError('SYNC_STORAGE_BUSY', 'Mailbox storage is temporarily unavailable. Retry to resume.', 503)
    }
    if (code === 'InvalidSearchResponse') {
      return new MailboxError('IMAP_INCOMPLETE_RESPONSE', 'The mailbox search returned incomplete results. Retry to resume.', 503)
    }
    if (typeof code === 'string' && connectionErrors.has(code) && !('tlsFailed' in error && error.tlsFailed)) {
      return new MailboxError('IMAP_CONNECTION_FAILED', 'Mailbox connection was interrupted. Completed messages were saved. Retry to resume.', 503)
    }
  }
  return new MailboxError('MAILBOX_SYNC_FAILED', 'Mailbox sync failed. Check IMAP authorization, folder settings and database access before retrying.', 503)
}
