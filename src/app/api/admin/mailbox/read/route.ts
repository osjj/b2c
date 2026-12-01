import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { MailboxError, requireMailboxAdmin, requireMailboxMutationRequest, safeMailboxError } from '@/lib/mailbox/errors'
import { markAllMailboxThreadsRead, markMailboxThread } from '@/lib/mailbox/store'
import { mailboxReadThroughSchema } from '@/lib/mailbox/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const threadReadSchema = z.object({
  threadKey: z.string().regex(/^[a-f0-9]{64}$/),
  isRead: z.boolean(),
  readThrough: mailboxReadThroughSchema.optional(),
}).strict().refine(input => input.isRead || input.readThrough === undefined)
const markAllReadSchema = z.object({
  markAllRead: z.literal(true),
}).strict()
const inputSchema = z.union([threadReadSchema, markAllReadSchema])
const headers = { 'Cache-Control': 'no-store' }

export async function POST(request: NextRequest) {
  try {
    await requireMailboxAdmin()
    requireMailboxMutationRequest(request)
    const input = inputSchema.safeParse(await request.json().catch(() => null))
    if (!input.success) throw new MailboxError('VALIDATION_FAILED', 'Invalid conversation or read state.')
    if ('markAllRead' in input.data) {
      return NextResponse.json({ success: true, reason: 'All conversations marked as read.', data: await markAllMailboxThreadsRead() }, { headers })
    }
    const { threadKey, isRead, readThrough } = input.data
    return NextResponse.json({ success: true, reason: 'Mailbox read state updated.', data: await markMailboxThread(threadKey, isRead, readThrough) }, { headers })
  } catch (error) {
    const safe = safeMailboxError(error)
    return NextResponse.json({ success: false, reason: safe.reason, code: safe.code }, { status: safe.status, headers })
  }
}
