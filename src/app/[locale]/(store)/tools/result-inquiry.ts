import { z } from 'zod'
import type { Locale } from '@/i18n/routing'
import { getToolCopy } from '@/lib/tool-copy'

export type ResultTool = 'ppe-calculator' | 'compliance-checker'
export const INQUIRY_MESSAGE_LIMIT = 6000
const TTL = 2 * 60 * 60 * 1000
const MAX_STORED_LENGTH = 32000
const draftId = z.uuid()

/** Store only validated inputs. Rebuild the editable message from them in the quote page's language. */
export function defineResultInquiry<T>(
  tool: ResultTool,
  schema: z.ZodType<T>,
  buildMessage: (input: T, locale: Locale) => string | null,
) {
  const key = (id: string) => `laifappe:${tool}-inquiry:${id}`
  const draft = z.strictObject({
    version: z.literal(1),
    tool: z.literal(tool),
    id: draftId,
    createdAt: z.number().int().nonnegative(),
    input: schema,
  })

  function read(id: string) {
    if (!draftId.safeParse(id).success) return null
    try {
      return window.sessionStorage.getItem(key(id))
    } catch {
      return null
    }
  }

  function restore(raw: string | null, id: string, locale: Locale, now = Date.now()) {
    if (!raw || raw.length > MAX_STORED_LENGTH || !Number.isFinite(now)) return null
    try {
      const value = draft.parse(JSON.parse(raw))
      const age = now - value.createdAt
      if (value.id !== id || age < 0 || age >= TTL) return null
      const message = buildMessage(value.input, locale)
      return message && message.length <= INQUIRY_MESSAGE_LIMIT ? message : null
    } catch {
      return null
    }
  }

  function save(input: T, locale: Locale) {
    const { labels } = getToolCopy(locale)
    const checked = schema.safeParse(input)
    if (!checked.success) {
      const oversized = checked.error.issues.some(issue => issue.code === 'too_big' && issue.origin === 'string')
      throw new Error(oversized ? labels.resultInquiryTooLong : labels.resultInquiryInvalid)
    }
    const message = buildMessage(checked.data, locale)
    if (!message) throw new Error(labels.resultInquiryInvalid)
    if (message.length > INQUIRY_MESSAGE_LIMIT) throw new Error(labels.resultInquiryTooLong)
    try {
      const id = window.crypto.randomUUID()
      const raw = JSON.stringify(draft.parse({ version: 1, tool, id, createdAt: Date.now(), input: checked.data }))
      if (raw.length > MAX_STORED_LENGTH) throw new Error()
      window.sessionStorage.setItem(key(id), raw)
      if (read(id) !== raw) throw new Error()
      return `/quote?source=tool-${tool}&tool=${tool}&draft=${id}`
    } catch {
      throw new Error(labels.resultInquiryStorage)
    }
  }

  return { save, read, restore }
}
