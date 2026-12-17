// Real finalization, AI adapter, snapshot and PDF/Excel renderers with isolated I/O.
// No .env, actual API, PrismaClient, database, R2 or user data.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import ExcelJS from 'exceljs'
import { jsPDF } from 'jspdf'

const nodeRequire = createRequire(import.meta.url)
const initialRevision = () => ({
  id: 'cmockrevision0000000000000', salesQuotationId: 'cmockquotation000000000000', state: 'DRAFT', version: 1,
  revisionNumber: 1, documentLanguage: 'ENGLISH', templateVersion: 'jordan-ai-v1', quotationDate: new Date('2026-09-06T00:00:00Z'), validUntil: null,
  currency: 'USD', currencyMinorUnit: 2, roundingMode: 'HALF_UP', customerSnapshot: { companyName: 'Isolated Buyer', contacts: [] },
  publicTerms: {}, subtotal: '3.00', discountAmount: '0', discountPercent: null, shippingFee: '0', otherFee: '0', taxRate: '0', taxAmount: '0', roundingAdjustment: '0', total: '3.00', totalCost: null, profit: null,
  salesQuotation: { quotationNumber: 'QT-ISOLATED' },
  items: [{ id: 'cmockitem00000000000000000', sortOrder: 0, quotationProductId: null, productId: null, nameEn: 'Sample', nameZh: null, model: null, sku: null, specifications: ['Material: Cotton'], unit: 'pcs', quantity: '3', unitPrice: '1', discountAmount: '0', discountPercent: null, unitCost: null, costCurrency: null, exchangeRate: null, internalNotes: null, lineTotal: '3', lineCost: null, assets: [] }],
})
let revision = initialRevision()
let attempts = []
let documents = []
const objects = new Map()
let apiCalls = 0
let failAi = false
let settings = null
let settingsReads = 0
const brandFiles = new Map()
const applyUpdate = (row, data) => {
  for (const [key, value] of Object.entries(data)) row[key] = value && typeof value === 'object' && 'increment' in value ? row[key] + value.increment : value
  return row
}
const matches = (row, where) => Object.entries(where).every(([key, value]) => value && typeof value === 'object' && 'in' in value ? value.in.includes(row[key]) : row[key] === value)
const db = {
  setting: { findUnique: async () => { settingsReads++; return settings ? { value: structuredClone(settings) } : null } },
  quotationSourceFile: { findFirst: async ({ where }) => brandFiles.get(where.id)?.metadata ?? null },
  salesQuotationRevision: {
    findUnique: async () => structuredClone(revision),
    update: async ({ data }) => applyUpdate(revision, data),
    updateMany: async ({ where, data }) => { if (!matches(revision, where)) return { count: 0 }; applyUpdate(revision, data); return { count: 1 } },
  },
  salesQuotationItem: { update: async ({ where, data }) => applyUpdate(revision.items.find((item) => item.id === where.id), data) },
  salesQuotationItemAsset: { update: async () => { throw new Error('Unexpected asset update') } },
  salesQuotationDocument: { createMany: async ({ data }) => { documents.push(...data) } },
  quotationAuditLog: { create: async () => ({}) },
  quotationFinalizationAttempt: {
    findUnique: async ({ where }) => {
      const attempt = attempts.find((entry) => entry.idempotencyKey === where.idempotencyKey)
      return attempt ? { ...attempt, revision, documents: documents.filter((doc) => doc.attemptId === attempt.id) } : null
    },
    create: async ({ data }) => { attempts.push(data); return data },
    update: async ({ where, data }) => applyUpdate(attempts.find((entry) => matches(entry, where)), data),
    updateMany: async ({ where, data }) => { const rows = attempts.filter((entry) => matches(entry, where)); rows.forEach((row) => applyUpdate(row, data)); return { count: rows.length } },
  },
  $transaction: async (work) => {
    const backup = structuredClone({ revision, attempts, documents })
    try { return await work(db) } catch (error) { ({ revision, attempts, documents } = backup); throw error }
  },
}
const storage = { provider: 'r2-private', get: async (key) => { const file = [...brandFiles.values()].find(file => file.metadata.objectKey === key); assert.ok(file); return { bytes: file.bytes, sha256: createHash('sha256').update(file.bytes).digest('hex'), sizeBytes: file.bytes.length, contentType: 'image/png' } }, put: async (key, bytes) => { objects.set(key, bytes) }, move: async (from, to) => { objects.set(to, objects.get(from)); objects.delete(from) }, delete: async (key) => { objects.delete(key) } }
const mocks = {
  '@/lib/prisma': 'export const prisma=require("quotation-finalize-test-state").db;',
  '../private-storage': 'export function getQuotationPrivateStorage(){return require("quotation-finalize-test-state").storage;}',
  'next/navigation': 'export function unstable_rethrow(){}',
}
const built = await build({ entryPoints: ['src/lib/quotation/services/finalize.ts'], bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external',
  define: { 'process.env': '__quotationTestEnvironment' },
  plugins: [{ name: 'isolate-finalize', setup(plugin) {
    plugin.onResolve({ filter: /.*/ }, ({ path }) => {
      if (path in mocks) return { path, namespace: 'mock' }
      if (path === 'quotation-finalize-test-state') return { path, external: true }
    })
    plugin.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: mocks[path], loader: 'js' }))
  } }],
})
const fixtureFetch = async (url, request) => {
  assert.equal(url, 'https://chat.glarivoglass.com/v1/chat/completions')
  assert.doesNotMatch(request.body, /data:image|QUOTATION ONLY|PRIVATE & LIMITED/i)
  apiCalls++
  if (failAi) return new Response('private upstream diagnostic', { status: 503 })
  return Response.json({ choices: [{ message: { content: JSON.stringify({ items: [{ position: 1, imageColumns: 1, noteIndices: [] }] }) }, finish_reason: 'stop' }] })
}
const finalizerModule = { exports: {} }
new Function('require', 'module', 'exports', '__quotationTestEnvironment', 'fetch', built.outputFiles[0].text)(
  (name) => name === 'quotation-finalize-test-state' ? { db, storage } : nodeRequire(name), finalizerModule, finalizerModule.exports,
  { NODE_ENV: 'test', OPENAI_API_ENDPOINT: 'https://chat.glarivoglass.com', OPENAI_API_KEY: 'test-only' }, fixtureFetch,
)
const input = { revisionId: revision.id, expectedVersion: 1, idempotencyKey: 'ae7bff72-6290-4a65-9e60-8ddba178715c' }
const result = await finalizerModule.exports.finalizeQuotationRevision(input, 'isolated-admin')
assert.equal(result.status, 'FINALIZED')
assert.equal(apiCalls, 1)
assert.equal(documents.length, 4)
const snapshotFile = documents.find((doc) => doc.documentType === 'SNAPSHOT_JSON')
const snapshot = JSON.parse(objects.get(snapshotFile.objectKey).toString())
assert.equal(snapshot.layout.model, 'gpt-5.6-sol')
assert.equal(snapshot.money.total, '3.00')
assert.deepEqual(snapshot.items[0].specifications, ['Material: Cotton'])
assert.equal((await finalizerModule.exports.finalizeQuotationRevision(input, 'isolated-admin')).status, 'FINALIZED')
assert.equal(apiCalls, 1, 'An idempotent replay must not call AI again')

revision = initialRevision(); attempts = []; documents = []; objects.clear(); failAi = true
await assert.rejects(finalizerModule.exports.finalizeQuotationRevision({ ...input, idempotencyKey: '68671528-1146-4d72-b0c2-d748985699e2' }, 'isolated-admin'), /AI quotation layout.*HTTP 503/)
assert.equal(apiCalls, 2)
assert.equal(revision.state, 'READY')
assert.equal(attempts[0].status, 'FAILED')
assert.equal(documents.length, 0)
assert.equal(objects.size, 0)
// Reproduce a saved draft without a seal, followed by newly saved company assets.
const logo = await sharp({ create: { width: 80, height: 40, channels: 3, background: '#123456' } }).png().toBuffer()
const originalSeal = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360"><circle cx="180" cy="180" r="160" fill="none" stroke="#b22" stroke-width="10"/></svg>')).png().toBuffer()
const registerPng = (id, bytes) => {
  brandFiles.set(id, { bytes, metadata: { objectKey: id, contentType: 'image/png', sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') } })
}
settings = { brand: { companyName: 'Current company', address: 'Current address' }, logoSourceId: '11111111-1111-4111-8111-111111111111', sealSourceId: '22222222-2222-4222-8222-222222222222', useSeal: true }
registerPng(settings.logoSourceId, logo)
registerPng(settings.sealSourceId, originalSeal)
const resetDraft = () => { revision = initialRevision(); attempts = []; documents = []; objects.clear(); failAi = false }
const storedSnapshot = () => JSON.parse(objects.get(documents.find(doc => doc.documentType === 'SNAPSHOT_JSON').objectKey).toString())
const finalizeNew = () => finalizerModule.exports.finalizeQuotationRevision({ ...input, idempotencyKey: randomUUID() }, 'isolated-admin')
resetDraft()
const brandInput = { ...input, idempotencyKey: randomUUID() }
await finalizerModule.exports.finalizeQuotationRevision(brandInput, 'isolated-admin')
const branded = storedSnapshot()
assert.equal(branded.brand.companyName, 'Current company')
assert.ok(branded.brand.logo); assert.ok(branded.brand.seal)
assert.equal(branded.customer.companyName, 'Isolated Buyer'); assert.equal(branded.money.total, '3.00')
// Legacy settings have no watermark key. The formal snapshot must already contain
// the composited pixels, including visible ink in the formerly empty center.
const seal = branded.brand.seal
assert.equal(seal.watermarked, true)
const markedBytes = Buffer.from(seal.dataUrl.split(',')[1], 'base64')
assert.equal(seal.sha256, createHash('sha256').update(markedBytes).digest('hex'))
assert.ok(!JSON.stringify(branded).includes(originalSeal.toString('base64')))
const center = await sharp(markedBytes).resize(100, 100).extract({ left: 30, top: 30, width: 40, height: 40 }).extractChannel('alpha').raw().toBuffer()
assert.ok(center.some(alpha => alpha > 0), 'The center of the stamp must contain visible watermark ink')
const customerExcel = new ExcelJS.Workbook(); await customerExcel.xlsx.load(objects.get(documents.find(doc => doc.documentType === 'CUSTOMER_EXCEL').objectKey))
assert.equal(customerExcel.getWorksheet('Quotation').getImages().length, 2)
assert.equal(customerExcel.getWorksheet('Quotation').views[0].state, 'normal')
const media = customerExcel.model.media.map(image => Buffer.from(image.buffer))
assert.ok(media.some(bytes => bytes.equals(markedBytes)))
assert.ok(!media.some(bytes => bytes.equals(originalSeal)))
const formalPdf = objects.get(documents.find(doc => doc.documentType === 'CUSTOMER_PDF').objectKey).toString('latin1')
// jsPDF stores a transparent PNG as two streams. Match both the color and alpha
// bytes in the actual PDF, using the same FAST compression as the Jordan template.
const stampStreams = new jsPDF().processPNG(markedBytes, 0, '', 'FAST')
assert.equal((formalPdf.match(/\/Subtype\s*\/Image\b/g) || []).length, 3, 'Logo, flattened stamp and its transparency mask only')
assert.ok(formalPdf.includes(stampStreams.data) && formalPdf.includes(stampStreams.sMask))
assert.ok(!formalPdf.includes(new jsPDF().processPNG(originalSeal, 0, '', 'FAST').data))
const beforeReplay = { reads: settingsReads, ai: apiCalls, files: [...objects.entries()].map(([key, bytes]) => [key, bytes.toString('base64')]) }
settings.useSeal = false
await finalizerModule.exports.finalizeQuotationRevision(brandInput, 'isolated-admin')
assert.equal(settingsReads, beforeReplay.reads); assert.equal(apiCalls, beforeReplay.ai)
assert.deepEqual([...objects.entries()].map(([key, bytes]) => [key, bytes.toString('base64')]), beforeReplay.files)
resetDraft(); await finalizeNew(); assert.equal(storedSnapshot().brand.seal, undefined)
settings.useSeal = true
resetDraft(); revision.revisionNumber = 2; await finalizeNew()
assert.notEqual(storedSnapshot().brand.seal.sha256, seal.sha256, 'Revision must affect the image itself')
resetDraft(); revision.salesQuotation.quotationNumber = 'QT-ISOLATED-OTHER'; await finalizeNew()
assert.notEqual(storedSnapshot().brand.seal.sha256, seal.sha256, 'Quotation number must affect the image itself')
settings.sealWatermark = { enabled: true, text: 'PRIVATE & LIMITED', opacity: 65 }
resetDraft(); await finalizeNew()
const customHash = storedSnapshot().brand.seal.sha256
assert.notEqual(customHash, seal.sha256)
settings.sealWatermark.opacity = 35
resetDraft(); await finalizeNew()
assert.notEqual(storedSnapshot().brand.seal.sha256, customHash)
settings.sealWatermark.enabled = false
resetDraft(); await finalizeNew()
const unmarked = storedSnapshot().brand.seal
assert.equal(unmarked.watermarked, undefined)
assert.equal(unmarked.dataUrl, 'data:image/png;base64,' + originalSeal.toString('base64'))
const savedSettings = settings
settings = null
resetDraft(); revision.customerSnapshot.quotationBrand = { ...branded.brand, seal: unmarked }; await finalizeNew()
assert.equal(storedSnapshot().brand.seal.sha256, seal.sha256, 'A legacy draft without settings must receive the default watermark')
settings = savedSettings
settings.sealWatermark.enabled = true
const callsBeforeFailure = apiCalls
// The same source under a second image role would expose unmarked bytes.
const logoId = settings.logoSourceId
settings.logoSourceId = settings.sealSourceId
resetDraft(); await assert.rejects(finalizeNew(), /公司 Logo 或产品图片与印章原图相同/)
assert.equal(revision.state, 'READY'); assert.equal(objects.size, 0); assert.equal(documents.length, 0); assert.equal(apiCalls, callsBeforeFailure)
settings.logoSourceId = logoId
// A bad PNG with matching storage metadata must not trigger a fallback to the raw seal.
registerPng(settings.sealSourceId, Buffer.from('invalid image'))
resetDraft(); await assert.rejects(finalizeNew(), /印章水印合成失败/)
assert.equal(revision.state, 'READY'); assert.equal(objects.size, 0); assert.equal(documents.length, 0); assert.equal(apiCalls, callsBeforeFailure)
registerPng(settings.sealSourceId, originalSeal)
resetDraft(); settings.sealSourceId = '33333333-3333-4333-8333-333333333333'
await assert.rejects(finalizeNew(), /Logo \/ 印章不可用/)
assert.equal(revision.state, 'READY'); assert.equal(objects.size, 0); assert.equal(documents.length, 0); assert.equal(apiCalls, callsBeforeFailure)
resetDraft(); settings.sealSourceId = '22222222-2222-4222-8222-222222222222'
brandFiles.get(settings.sealSourceId).metadata.sha256 = '0'.repeat(64)
await assert.rejects(finalizeNew(), /品牌图片完整性校验失败/)
assert.equal(revision.state, 'READY'); assert.equal(objects.size, 0); assert.equal(apiCalls, callsBeforeFailure)
process.stdout.write('PASS: real finalizer, current Logo/seal on stale drafts, dynamic watermark pixels in snapshot/PDF/Excel, unfrozen Excel, disabled/missing/corrupt seal, immutable replay and AI failure recovery. All external I/O mocked.\n')
