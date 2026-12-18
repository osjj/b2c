import 'server-only'

import { Prisma } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth-utils'
import { prisma } from '@/lib/prisma'
import { CertificateError } from './types'

export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
}

export async function certificateAdmin() {
  const user = await getCurrentUser()
  if (!user?.id) throw new CertificateError(401, '请登录后台。')
  // The JWT role is a login-time snapshot. Revocation must take effect for the next file request.
  if (user.role !== 'ADMIN' || !await prisma.user.findFirst({
    where: { id: user.id, role: 'ADMIN' }, select: { id: true },
  })) throw new CertificateError(403, '仅限管理员访问。')
  return user.id
}

export function certificateFailure(error: unknown) {
  let status = 503
  let reason = '证书服务暂时不可用，请刷新确认操作结果。'
  if (error instanceof CertificateError) {
    status = error.status
    reason = error.message
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (['P2002', 'P2003', 'P2025', 'P2034'].includes(error.code)) {
      status = 409
      reason = '证书或产品关联已变更，请刷新后重试。'
    } else if (error.code === 'P2021' || error.code === 'P2022') {
      reason = '证书库尚未就绪，请确认数据库迁移已完成。'
    }
  }
  return Response.json({ success: false, reason }, { status, headers: privateHeaders })
}
