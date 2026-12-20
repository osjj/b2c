import { createHash, randomUUID } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'

import sharp from 'sharp'

import { validateQuotationImage } from '../quotation/file-validation'
import { getQuotationPrivateStorage, type QuotationPrivateStorage } from '../quotation/private-storage'
import { CertificateError, MAX_FILE_BYTES, MAX_FILES, MAX_NEW_BYTES } from './types'

export type StoredCertificateFile = {
  id: string
  filename: string
  contentType: string
  sizeBytes: number
  storageProvider: string
  sha256: string
}

const PREFIX = 'quotation/certificates'
const ACCEPTED = new Map([
  ['application/pdf', /\.pdf$/i],
  ['image/png', /\.png$/i],
  ['image/jpeg', /\.jpe?g$/i],
  ['image/webp', /\.webp$/i],
])

function objectKey(id: string) {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)) {
    throw new CertificateError(400, '证书附件编号无效。')
  }
  return `${PREFIX}/${id}`
}

// Resolve existing symlinks even when the destination directory is not created yet.
async function physicalPath(path: string): Promise<string> {
  try {
    return await realpath(path)
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT' || dirname(path) === path) throw error
    return resolve(await physicalPath(dirname(path)), basename(path))
  }
}

async function privateStorage(): Promise<QuotationPrivateStorage> {
  try {
    const storage = getQuotationPrivateStorage()
    if (storage.provider === 'r2-private') {
      const endpoint = new URL(process.env.QUOTATION_PRIVATE_R2_ENDPOINT ?? '')
      const bucket = process.env.QUOTATION_PRIVATE_R2_BUCKET?.trim()
      if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash
        || !bucket || bucket === (process.env.R2_BUCKET_NAME || 'medusa').trim()) {
        throw new Error('Invalid private bucket')
      }
    } else {
      const root = process.env.QUOTATION_PRIVATE_LOCAL_ROOT || resolve(tmpdir(), 'b2c-quotation-private')
      const target = await physicalPath(resolve(root, PREFIX))
      for (const directory of ['public', '.next/static']) {
        const path = relative(await physicalPath(resolve(directory)), target)
        if (!isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)) throw new Error('Public directory')
      }
    }
    return storage
  } catch {
    throw new CertificateError(503, '证书私有存储未正确配置，请联系管理员。')
  }
}

function displayName(filename: string) {
  const leaf = filename.split(/[\\/]/).at(-1) ?? ''
  return leaf.replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, '').replace(/[<>:"|?*]/g, '_').trim().replace(/^\.+/, '')
}

export function certificateDisposition(filename: string, download: boolean): string {
  const name = displayName(filename) || 'certificate'
  const fallback = name.replace(/[^a-zA-Z0-9._-]+/g, '_')
  const utf8 = encodeURIComponent(name).replace(/['()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase())
  return `${download ? 'attachment' : 'inline'}; filename="${fallback}"; filename*=UTF-8''${utf8}`
}

const invalidPdf = 'PDF 文件不完整或格式无效，请检查原件。'
const activePdf = '请上传不含脚本、嵌入附件或交互式内容的 PDF 证书。'

function checkPdfStructure(bytes: Buffer) {
  const pdf = bytes.toString('latin1')
  const tail = /startxref\s+(\d{1,10})\s+%%EOF\s*$/.exec(pdf.slice(-2048))
  const offset = Number(tail?.[1])
  const xref = pdf.slice(offset, pdf.lastIndexOf('startxref'))
  const classic = /^xref\s+\d+\s+\d+\s/.test(xref) && /trailer\s*<</.test(xref)
  const stream = /^\d+\s+\d+\s+obj\s*<</.test(xref) && /\/Type\s*\/XRef\b/.test(xref)
  if (!/^%PDF-(?:1\.[0-7]|2\.0)[\r\n]/.test(pdf) || !tail || offset < 9 || !(classic || stream)
    || !/\/Size\s+\d+\b/.test(xref) || !/\/(?:Root|Prev)\s+\d+\b/.test(xref)) {
    throw new CertificateError(400, invalidPdf)
  }

  // Screen explicit PDF names, including hex escapes. This is not a malware scanner.
  for (const token of pdf.matchAll(/\/((?:[A-Za-z]|#[\da-fA-F]{2}){1,32})(?=[\s()[\]<>/%])/g)) {
    const name = token[1].replace(/#([a-f\d]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    if (/^(?:JavaScript|Launch|EmbeddedFiles?|RichMedia|SubmitForm|ImportData|GoToE|XFA)$/.test(name)
      || (name === 'JS' && /^\s*(?:\(|<|\d+\s+\d+\s+R\b)/.test(pdf.slice(token.index + token[0].length)))) {
      throw new CertificateError(400, activePdf)
    }
  }
}

// PDF.js returns action and attachment dictionaries as objects or maps, depending on the version.
function hasPdfEntries(value: unknown): boolean {
  if (value instanceof Map) return value.size > 0
  return value !== null && typeof value === 'object' && Object.keys(value).length > 0
}

async function validatePdf(bytes: Buffer) {
  checkPdfStructure(bytes)
  const { getDocument, VerbosityLevel } = await import('unpdf/pdfjs').catch(() => {
    throw new CertificateError(503, '无法加载 PDF 校验组件，请检查服务器的 Node.js 版本和项目依赖。')
  })
  // PDF.js may take ownership of its input. Keep the original bytes for hashing and private storage.
  const task = getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
    disableFontFace: true,
    stopAtErrors: true,
    verbosity: VerbosityLevel.ERRORS,
  })
  try {
    // Let the reader open the file without credentials, including PDFs with copy/edit restrictions.
    const doc = await task.promise
    if (!doc.numPages) throw new CertificateError(400, invalidPdf)
    // PDF.js 5.6 counts a signature field's missing "actions" property as JavaScript.
    // Inspect the actions themselves, including those on the widget annotations below.
    const fields = await doc.getFieldObjects()
    const hasFieldActions = Object.values(fields ?? {}).some(group =>
      group.some(field => 'actions' in field && hasPdfEntries(field.actions)),
    )
    if (hasFieldActions || hasPdfEntries(await doc.getJSActions()) || hasPdfEntries(await doc.getAttachments())) {
      throw new CertificateError(400, activePdf)
    }
    for (let index = 1; index <= doc.numPages; index++) {
      const page = await doc.getPage(index)
      const annotations = await page.getAnnotations({ intent: 'any' })
      if (hasPdfEntries(await page.getJSActions()) || annotations.some(
        item => item.subtype === 'FileAttachment' || item.subtype === 'RichMedia' || hasPdfEntries(item.actions),
      )) {
        throw new CertificateError(400, activePdf)
      }
    }
  } catch (error) {
    if (error instanceof CertificateError) throw error
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new CertificateError(400, '这份 PDF 需要输入密码才能打开，请上传可直接打开的 PDF 证书。')
    }
    throw new CertificateError(400, invalidPdf)
  } finally {
    await task.destroy()
  }
}

async function validateFile(file: File) {
  const filename = displayName(file.name)
  if (filename.length > 180 || !ACCEPTED.get(file.type)?.test(filename)) {
    throw new CertificateError(400, '请上传文件名不超过 180 字符、扩展名与类型一致的 PDF、PNG、JPEG 或 WebP。')
  }
  const bytes = Buffer.from(await file.arrayBuffer().catch(() => {
    throw new CertificateError(400, '证书附件读取失败，请重新选择文件。')
  }))
  if (!bytes.length || file.size !== bytes.length) throw new CertificateError(400, '证书附件读取不完整。')
  if (file.type === 'application/pdf') {
    await validatePdf(bytes)
  } else {
    try {
      await validateQuotationImage({ filename, contentType: file.type, bytes })
      // Decode the entire image; a valid header alone does not prove the data is intact.
      const image = sharp(bytes, { failOn: 'warning', limitInputPixels: 40_000_000 }).timeout({ seconds: 10 })
      if (((await image.metadata()).pages ?? 1) !== 1) throw new Error('Multi-page image')
      await image.raw().toBuffer()
    } catch {
      throw new CertificateError(400, '证书图片格式不符、已损坏或超过 4000 万像素，请上传单张静态图片。')
    }
  }
  return {
    bytes,
    metadata: {
      id: randomUUID(), filename, contentType: file.type, sizeBytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    },
  }
}

async function removeUploads(storage: QuotationPrivateStorage, files: StoredCertificateFile[]) {
  const results = await Promise.allSettled(files.map(async file => {
    if (file.storageProvider !== storage.provider) throw new Error('Provider mismatch')
    await storage.delete(objectKey(file.id), { signal: AbortSignal.timeout(10_000) })
  }))
  if (results.some(result => result.status === 'rejected')) {
    throw new CertificateError(503, '未能清理未保存的证书附件，请联系管理员。')
  }
}

/** Only compensate newly written objects when the database write is known to have rolled back. */
export async function discardCertificateFiles(files: StoredCertificateFile[]): Promise<void> {
  if (files.length) await removeUploads(await privateStorage(), files)
}

export async function storeCertificateFiles(files: File[]): Promise<StoredCertificateFile[]> {
  if (!files.length) return []
  if (files.length > MAX_FILES || files.some(file => file.size > MAX_FILE_BYTES)
    || files.reduce((total, file) => total + file.size, 0) > MAX_NEW_BYTES) {
    throw new CertificateError(413, '最多 10 个附件，单份不超过 12 MiB，单次新增合计不超过 24 MiB。')
  }
  const storage = await privateStorage()
  const uploads = []
  // Validate the whole batch before writing, decoding just one full image at a time.
  for (const file of files) uploads.push(await validateFile(file))
  const attempted: StoredCertificateFile[] = []
  try {
    const signal = AbortSignal.timeout(60_000)
    for (const { bytes, metadata } of uploads) {
      attempted.push({ ...metadata, storageProvider: storage.provider })
      const stored = await storage.put(objectKey(metadata.id), bytes, metadata.contentType, { signal })
      if (stored.sha256 !== metadata.sha256 || stored.sizeBytes !== bytes.length) throw new Error('Invalid upload')
    }
    return attempted
  } catch {
    await removeUploads(storage, attempted)
    throw new CertificateError(503, '未能保存证书附件，请稍后重试。')
  }
}

export async function readCertificateFile(file: StoredCertificateFile): Promise<Buffer> {
  const key = objectKey(file.id)
  const storage = await privateStorage()
  if (file.storageProvider !== storage.provider || !Number.isSafeInteger(file.sizeBytes)
    || file.sizeBytes < 1 || file.sizeBytes > MAX_FILE_BYTES || !ACCEPTED.get(file.contentType)?.test(file.filename)
    || !/^[a-f0-9]{64}$/.test(file.sha256)) {
    throw new CertificateError(503, '证书附件信息校验失败，请联系管理员。')
  }
  try {
    const stored = await storage.get(key, file.contentType, { maxBytes: file.sizeBytes })
    if (stored.sha256 !== file.sha256 || stored.bytes.length !== file.sizeBytes || stored.contentType !== file.contentType) {
      throw new Error('Integrity mismatch')
    }
    // The local adapter gets its MIME type from the row, so verify it against the bytes too.
    if (file.contentType === 'application/pdf') {
      if (stored.bytes.toString('latin1', 0, 5) !== '%PDF-') throw new Error('Invalid PDF header')
    } else {
      await validateQuotationImage({ filename: file.filename, contentType: file.contentType, bytes: stored.bytes })
    }
    return stored.bytes
  } catch {
    throw new CertificateError(503, '证书附件暂时无法读取或内容校验失败。')
  }
}
