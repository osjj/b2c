import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getAdminSentHistory } from '@/lib/admin-sent-history'
import { sentHistorySourceFilterSchema } from '@/lib/admin-sent-history-types'
import { MailboxError, requireMailboxAdmin, safeMailboxError } from '@/lib/mailbox/errors'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }
const filters = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  q: z.string().trim().max(254).refine(value => !value.includes('\0')).default(''),
  source: sentHistorySourceFilterSchema.default('all'),
})

export async function GET(request: NextRequest) {
  try {
    await requireMailboxAdmin()
    const parsed = filters.safeParse(Object.fromEntries(request.nextUrl.searchParams))
    if (!parsed.success) throw new MailboxError('VALIDATION_FAILED', '请输入有效的发送记录页码、来源或关键词。')
    const data = await getAdminSentHistory({ page: parsed.data.page, pageSize: 20, query: parsed.data.q, source: parsed.data.source })
    return NextResponse.json({ success: true, reason: '发送记录已加载。', data }, { headers })
  } catch (error) {
    const safe = safeMailboxError(error)
    return NextResponse.json({ success: false, reason: safe.reason, code: safe.code }, { status: safe.status, headers })
  }
}
