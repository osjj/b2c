import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { type TestContext } from 'node:test'

import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { jsPDF } from 'jspdf'
import sharp from 'sharp'

import { certificateDisposition, discardCertificateFiles, readCertificateFile, storeCertificateFiles } from './storage'
import { CertificateError, MAX_FILE_BYTES } from './types'

async function usePrivateFixture(t: TestContext) {
  const previous = process.env
  const root = await mkdtemp(join(tmpdir(), 'certificate-test-'))
  process.env = { NODE_ENV: 'test', QUOTATION_PRIVATE_STORAGE_PROVIDER: 'local', QUOTATION_PRIVATE_LOCAL_ROOT: root }
  t.after(async () => {
    process.env = previous
    await rm(root, { recursive: true, force: true })
  })
  return root
}

const pdf = new jsPDF().text('Sample certificate', 10, 10).output()
const original = Buffer.from(pdf, 'latin1')
const sample = new File([original], '../文件夹\\证书 (一).PDF', { type: 'application/pdf' })
const status = (code: number) => (error: unknown) => error instanceof CertificateError && error.status === code

function restrictedPdf(userPassword = '') {
  return new jsPDF({
    encryption: { ownerPassword: 'fixture-owner', userPassword, userPermissions: ['print'] },
  }).text('Sample certificate', 10, 10)
}

// Synthetic PDF structure only. Signature widgets omit the actions property in PDF.js field data.
function signaturePdf(extra?: 'script' | 'attachment') {
  const action = extra === 'script' ? '/A << /S /JavaScript /JS (void 0) >>' : ''
  const annotation = extra === 'attachment'
    ? '/Subtype /FileAttachment /FS << /F (note.txt) /EF << /F 6 0 R >> >>'
    : '/Subtype /Stamp /Name /Approved'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [4 0 R] /SigFlags 3 >> >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Annots [4 0 R 5 0 R] >>',
    `<< /Type /Annot /Subtype /Widget /FT /Sig /T (Signature) /Rect [0 0 10 10] /V << /Type /Sig >> ${action} >>`,
    `<< /Type /Annot /Rect [20 20 100 80] ${annotation} >>`,
  ]
  if (extra === 'attachment') objects.push('<< /Length 4 >>\nstream\nnote\nendstream')
  let body = '%PDF-1.7\n'
  const xref = objects.map((object, index) => {
    const offset = String(body.length).padStart(10, '0')
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
    return `${offset} 00000 n \n`
  })
  const count = objects.length + 1
  const trailer = `xref\n0 ${count}\n0000000000 65535 f \n${xref.join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF`
  return new File([body, trailer], 'signature.pdf', { type: 'application/pdf' })
}

test('preserves a PDF with a signature widget and a static approval stamp byte for byte', async t => {
  await usePrivateFixture(t)
  const file = signaturePdf()
  const [stored] = await storeCertificateFiles([file])
  assert.deepEqual(await readCertificateFile(stored), Buffer.from(await file.arrayBuffer()))
})

test('a signature widget never exempts scripts or attached files from batch validation', async t => {
  const root = await usePrivateFixture(t)
  for (const file of [signaturePdf('script'), signaturePdf('attachment')]) {
    await assert.rejects(storeCertificateFiles([sample, file]), status(400))
  }
  assert.deepEqual(await readdir(root), [])
})

test('preserves the original permission-restricted PDF when opening requires no password', async t => {
  await usePrivateFixture(t)
  const bytes = Buffer.from(restrictedPdf().output('arraybuffer'))
  assert.match(bytes.toString('latin1'), /\/Encrypt\b/)
  const file = new File([bytes], 'restricted.pdf', { type: 'application/pdf' })
  const [stored] = await storeCertificateFiles([file])
  assert.deepEqual(await readCertificateFile(stored), bytes)
})

test('rejects a PDF requiring an opening password before saving any file in the batch', async t => {
  const root = await usePrivateFixture(t)
  const bytes = restrictedPdf('fixture-reader').output('arraybuffer')
  const file = new File([bytes], 'locked.pdf', { type: 'application/pdf' })
  await assert.rejects(storeCertificateFiles([sample, file]), (error: unknown) =>
    error instanceof CertificateError && error.status === 400 && /需要输入密码/.test(error.message))
  assert.deepEqual(await readdir(root), [])
})

test('preserves PDF and image bytes in opaque private objects; compensation targets new files only', async t => {
  const root = await usePrivateFixture(t)
  const image = sharp({ create: { width: 4, height: 8, channels: 3, background: 'green' } })
  const images = await Promise.all((['png', 'jpeg', 'webp'] as const).map(async ext => {
    const bytes = await image.clone().toFormat(ext).toBuffer()
    return new File([new Uint8Array(bytes)], `证书.${ext}`, { type: 'image/' + ext })
  }))
  const files = [sample, ...images]
  const stored = await storeCertificateFiles(files)
  assert.equal(stored[0].filename, '证书 (一).PDF')
  assert.deepEqual((await readdir(join(root, 'quotation/certificates'))).sort(), stored.map(row => row.id).sort())
  for (const [index, row] of stored.entries()) {
    assert.deepEqual(await readCertificateFile(row), Buffer.from(await files[index].arrayBuffer()))
  }
  const duplicate = await storeCertificateFiles([sample])
  assert.notEqual(duplicate[0].id, stored[0].id)
  await discardCertificateFiles(stored)
  await assert.rejects(readCertificateFile(stored[0]), status(503))
  assert.deepEqual(await readCertificateFile(duplicate[0]), original)
})

test('rejects malformed, active and disguised attachments before writing any batch member', async t => {
  const root = await usePrivateFixture(t)
  const png = await sharp({ create: { width: 30, height: 30, channels: 3, background: 'blue' } }).png().toBuffer()
  const badPdf = (value: string) => new File([Buffer.from(value, 'latin1')], 'test.pdf', { type: 'application/pdf' })
  const badFiles = [
    badPdf(''), badPdf(pdf.slice(0, -5)), badPdf(pdf.replace(/startxref\s+\d+/, 'startxref 1')),
    badPdf('%PDF-1.7\nxref\n0 1\n0000000000 65535 f \ntrailer\n<</Size 1 /Root 0 0 R>>\nstartxref\n9\n%%EOF'),
    badPdf(restrictedPdf().addJS('void 0').output()),
    badPdf(pdf.replace('/Root', '/EmbeddedFiles << >> /Root')),
    badPdf(pdf.replace('trailer', 'invalid')), badPdf(pdf.replace('/Root', '/Root 20 0 R /S /Java#53cript /JS')),
    badPdf(pdf.replace('/Root', '/Root 20 0 R /S /Launch /JS')),
    new File([original], 'a.png', { type: 'application/pdf' }),
    new File([original], 'a.png', { type: 'image/png' }),
    new File([new Uint8Array(png.subarray(0, 54))], 'a.png', { type: 'image/png' }),
    new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' }),
  ]
  for (const invalid of badFiles) await assert.rejects(storeCertificateFiles([sample, invalid]), status(400))
  const max = new File([new Uint8Array(MAX_FILE_BYTES)], 'a.png', { type: 'image/png' })
  await assert.rejects(storeCertificateFiles([new File([max, 'x'], 'large.png')]), status(413))
  await assert.rejects(storeCertificateFiles([max, max, sample]), status(413))
  await assert.rejects(storeCertificateFiles(Array(11).fill(sample)), status(413))
  assert.deepEqual(await readdir(root), [])
})

test('rejects provider, path, MIME, length and digest mismatches on read', async t => {
  const root = await usePrivateFixture(t)
  const [file] = await storeCertificateFiles([sample])
  await assert.rejects(readCertificateFile({ ...file, id: '../source' }), status(400))
  await assert.rejects(readCertificateFile({ ...file, storageProvider: 'r2-private' }), status(503))
  await assert.rejects(readCertificateFile({ ...file, contentType: 'text/html' }), status(503))
  await assert.rejects(readCertificateFile({ ...file, filename: 'test.png', contentType: 'image/png' }), status(503))
  await assert.rejects(readCertificateFile({ ...file, sizeBytes: file.sizeBytes - 1 }), status(503))
  await assert.rejects(readCertificateFile({ ...file, sha256: 'a'.repeat(64) }), status(503))
  await writeFile(join(root, 'quotation/certificates', file.id), Buffer.alloc(file.sizeBytes))
  await assert.rejects(readCertificateFile(file), status(503))
})

test('fails closed for unsafe storage and compensates a partial private upload', async t => {
  await usePrivateFixture(t)
  process.env.QUOTATION_PRIVATE_LOCAL_ROOT = 'public'
  await assert.rejects(storeCertificateFiles([sample]), status(503))
  process.env = { NODE_ENV: 'production', QUOTATION_PRIVATE_STORAGE_PROVIDER: 'local' }
  await assert.rejects(storeCertificateFiles([sample]), status(503))

  const attempted: string[] = []
  const deleted: string[] = []
  t.mock.method(S3Client.prototype, 'send', async (command: PutObjectCommand | DeleteObjectCommand) => {
    const key = command.input.Key ?? ''
    if (command instanceof PutObjectCommand) {
      attempted.push(key)
      if (attempted.length > 1) throw new Error('Fixture failure')
    } else if (command instanceof DeleteObjectCommand) deleted.push(key)
  })
  Object.assign(process.env, {
    QUOTATION_PRIVATE_STORAGE_PROVIDER: 'r2-private', QUOTATION_PRIVATE_R2_ENDPOINT: 'https://fixture.invalid',
    QUOTATION_PRIVATE_R2_ACCESS_KEY_ID: 'test', QUOTATION_PRIVATE_R2_SECRET_ACCESS_KEY: 'test',
    QUOTATION_PRIVATE_R2_BUCKET: 'public', R2_BUCKET_NAME: 'public',
  })
  await assert.rejects(storeCertificateFiles([sample]), status(503))
  process.env.QUOTATION_PRIVATE_R2_BUCKET = 'private'
  process.env.QUOTATION_PRIVATE_R2_ENDPOINT = 'http://fixture.invalid'
  await assert.rejects(storeCertificateFiles([sample]), status(503))
  assert.equal(attempted.length, 0)
  process.env.QUOTATION_PRIVATE_R2_ENDPOINT = 'https://fixture.invalid'
  await assert.rejects(storeCertificateFiles([sample, sample]), status(503))
  assert.equal(attempted.length, 2)
  assert.deepEqual(attempted.sort(), deleted.sort())
})

test('content disposition keeps international display names with safe ASCII fallback', () => {
  const value = certificateDisposition('..\\证书\r\n" (v1).pdf', true)
  assert.match(value, /^attachment; filename="[^"]+"; filename\*=UTF-8''/)
  assert.doesNotMatch(value, /[\r\n\\/]|%0A|%0D/)
  assert.equal(decodeURIComponent(value.split("''")[1]), '证书_ (v1).pdf')
  assert.match(certificateDisposition('file.pdf', false), /^inline; filename="file.pdf";/)
})
