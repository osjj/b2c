import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { certificateAdmin, certificateFailure, privateHeaders } from '@/lib/certificates/http'
import { certificateDisposition, readCertificateFile } from '@/lib/certificates/storage'
import { CertificateError } from '@/lib/certificates/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await certificateAdmin()
    const { id } = await params
    const { search } = new URL(request.url)
    const missing = new CertificateError(404, '证书附件不存在或已移除。')
    if (!z.string().uuid().safeParse(id).success || (search && search !== '?download=1')) throw missing
    const file = await prisma.internalCertificateFile.findFirst({
      where: { id, removedAt: null },
      select: { id: true, filename: true, contentType: true, sizeBytes: true, storageProvider: true, sha256: true },
    })
    if (!file) throw missing
    const bytes = await readCertificateFile(file)
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...privateHeaders,
        'Content-Type': file.contentType,
        'Content-Length': String(bytes.length),
        'Content-Disposition': certificateDisposition(file.filename, search === '?download=1'),
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        'X-Frame-Options': 'DENY',
      },
    })
  } catch (error) {
    return certificateFailure(error)
  }
}
