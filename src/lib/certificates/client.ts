import { z } from 'zod'
import {
  CertificateError, listResultSchema, productsResultSchema, type CertificateInput, type CertificateQuery,
  type Command, type ProductQuery, type ProductTarget,
} from './types'

const resultSchema = z.object({ success: z.boolean(), reason: z.string(), data: z.unknown().optional() })

async function request(body: Command | FormData) {
  const headers = new Headers({ 'X-Certificate-Request': '1' })
  if (!(body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api/admin/certificates', {
    method: 'POST', headers, body: body instanceof FormData ? body : JSON.stringify(body),
    cache: 'no-store', redirect: 'error',
  }).catch(() => null)
  if (!response) throw new CertificateError(0, '网络连接失败，请刷新确认操作结果。')
  const result = resultSchema.safeParse(await response.json().catch(() => null))
  if (!result.success) throw new CertificateError(response.status === 413 ? 413 : 0, response.status === 413 ? '附件超过服务器上传限制。' : '无法确认操作结果，请刷新后重试。')
  if (!response.ok || !result.data.success) throw new CertificateError(response.status, result.data.reason || '证书操作失败。')
  return result.data.data
}

export async function listCertificates(query: CertificateQuery) {
  return listResultSchema.parse(await request({ ...query, action: 'list' }))
}

export async function searchProducts(query: ProductQuery) {
  return productsResultSchema.parse(await request({ ...query, action: 'products' }))
}

export async function saveCertificate(data: CertificateInput, files: File[]) {
  const form = new FormData()
  form.set('data', JSON.stringify(data))
  for (const file of files) form.append('files', file)
  await request(form)
}

export async function archiveCertificate(id: string, version: number, archived: boolean) {
  await request({ action: 'archive', id, version, archived })
}

export async function linkCertificate(id: string, version: number, target: ProductTarget, linked: boolean) {
  await request({ action: 'link', id, version, target, linked })
}
