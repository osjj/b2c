import { certificateAdmin, certificateFailure, privateHeaders } from '@/lib/certificates/http'
import { changeCertificate, saveCertificate } from '@/lib/certificates/mutations'
import { listCertificates, searchProducts } from '@/lib/certificates/queries'
import { CertificateError, commandSchema, MAX_NEW_BYTES, saveSchema } from '@/lib/certificates/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const invalid = () => new CertificateError(400, '请检查证书资料和附件格式。')

// Bound the actual request stream, including multipart framing, before parsing it into files.
async function readBody(request: Request, contentType: string, limit: number) {
  const reader = request.body?.getReader()
  if (!reader) throw invalid()
  const tooLarge = new CertificateError(413, '请求过大，请分批上传附件。')
  if (Number(request.headers.get('content-length')) > limit) throw tooLarge
  const parts: Uint8Array[] = []
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.length
    if (length > limit) {
      await reader.cancel().catch(() => {})
      throw tooLarge
    }
    parts.push(value)
  }
  return new Response(Buffer.concat(parts, length), { headers: { 'Content-Type': contentType } })
}

async function handleSave(body: Response, adminId: string) {
  const form = await body.formData().catch(() => null)
  if (!form || form.getAll('data').length !== 1 || [...form.keys()].some(k => k !== 'data' && k !== 'files')) throw invalid()
  const value = form.get('data')
  const files = form.getAll('files')
  if (typeof value !== 'string' || value.length > 100000 || !files.every(file => typeof file !== 'string')) throw invalid()
  let raw: unknown
  try { raw = JSON.parse(value) } catch { throw invalid() }
  const parsed = saveSchema.safeParse(raw)
  if (!parsed.success) throw invalid()
  await saveCertificate(parsed.data, files, adminId)
}

export async function POST(request: Request) {
  try {
    const adminId = await certificateAdmin()
    const site = request.headers.get('sec-fetch-site')
    // Require a same-origin fetch (a normal cross-origin HTML form cannot set this custom header).
    if (request.headers.get('x-certificate-request') !== '1' || (site && site !== 'same-origin')) {
      throw new CertificateError(403, '请从后台页面操作。')
    }
    const type = request.headers.get('content-type') ?? ''
    let data: unknown = null
    if (/^multipart\/form-data\s*;/i.test(type)) {
      await handleSave(await readBody(request, type, MAX_NEW_BYTES + 512 * 1024), adminId)
    } else if (/^application\/json(?:;|$)/i.test(type)) {
      const body = await readBody(request, type, 16 * 1024)
      const parsed = commandSchema.safeParse(await body.json().catch(() => null))
      if (!parsed.success) throw invalid()
      const command = parsed.data
      if (command.action === 'list') data = await listCertificates(command)
      else if (command.action === 'products') data = await searchProducts(command)
      else await changeCertificate(command)
    } else {
      throw new CertificateError(415, '不支持的请求格式。')
    }
    return Response.json({ success: true, reason: '', data }, { headers: privateHeaders })
  } catch (error) {
    return certificateFailure(error)
  }
}
