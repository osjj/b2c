import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import test from 'node:test'
import { PrismaClient } from '@prisma/client'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const url = process.env.COMMERCE_TEST_DATABASE_URL || process.env.MAILBOX_TEST_DATABASE_URL

test('order and quote persist authoritative currency snapshots, reject draft items and serialize retries', { skip: !url }, async () => {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname), 'requires a disposable local PostgreSQL database')
  const db = new PrismaClient({ datasourceUrl: url })
  const id = randomUUID()
  const email = id + '@example.test'
  const settingsKey = 'test-currency-' + id
  const quoteKey = 'quote_list_receipt.' + id
  const gloveId = randomUUID()
  const currencySettings = rate => ({ baseCurrency: 'USD', rates: { USD: 1, EUR: rate }, roundingDecimals: 2 })
  let cartId
  const fixture = {
    db: db.$extends({ query: { setting: {
      findUnique({ args, query }) {
        if (args.where.key === 'currency_settings') args.where.key = settingsKey
        return query(args)
      },
    } } }),
    readCart: () => db.cart.findUnique({ where: { id: cartId }, include: { items: true } }),
  }
  const mocks = {
    'server-only': '',
    '@/lib/prisma': 'export const prisma = require("fixture").db',
    '@/lib/auth': 'export const auth = async () => null',
    '@/lib/checkout-cart': 'export const findCheckoutCart = require("fixture").readCart',
    '@/i18n/revalidate': 'export function revalidateStorefrontPath(){}',
    '@/i18n/navigation': 'export const redirect = route => route',
    'next-intl/server': 'export const getLocale = () => "en"',
    'next/cache': 'export const unstable_cache = fn => fn',
  }
  const built = await build({
    stdin: { contents: "export {createOrder} from './src/actions/orders'; export {createQuote, getVisibleCommerceItems} from './src/actions/quotes'", resolveDir: process.cwd() },
    bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external', external: ['fixture'],
    plugins: [{ name: 'local-commerce', setup(plugin) {
      plugin.onResolve({ filter: /.*/ }, ({ path }) => path in mocks ? { path, namespace: 'test' } : undefined)
      plugin.onLoad({ filter: /.*/, namespace: 'test' }, ({ path }) => ({ contents: mocks[path], loader: 'js' }))
    } }],
  })
  const actions = { exports: {} }
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(key => key === 'fixture' ? fixture : require(key), actions, actions.exports)
  const { createOrder, createQuote, getVisibleCommerceItems } = actions.exports
  try {
    await db.setting.create({ data: { key: settingsKey, value: currencySettings(0.92) } })
    const product = await db.product.create({ data: {
      name: 'Test gloves', slug: id, price: 12.34, stock: 30,
      translations: {create: { locale: 'fr', name: 'Gants de test', status: 'PUBLISHED' }},
    } })
    const item = { productId: product.id, quantity: 3, price: 0.01, name: 'Forged client name' }
    const input = { name: 'Test', email, locale: 'fr', currency: 'EUR', exchangeRate: 123, submissionId: id, items: [item] }
    const results = await Promise.all([createQuote(input), createQuote(input)])
    assert.equal(results[0].success, true)
    assert.equal(results[0].quoteNumber, results[1].quoteNumber)
    assert.equal(await db.quote.count({ where: { email } }), 1)
    const quote = await db.quote.findUniqueOrThrow({ where: { quoteNumber: results[0].quoteNumber }, include: { items: true } })
    assert.equal(quote.items[0].name, 'Gants de test')
    assert.equal(quote.items[0].price.toString(), '11.35')
    assert.equal(quote.currency, 'EUR')
    assert.equal(quote.exchangeRate.toString(), '0.92')
    await db.setting.update({ where: { key: settingsKey }, data: { value: currencySettings(0.81) } })
    assert.equal((await createQuote(input)).receipt.exchangeRate, '0.92000000')
    assert.equal((await createQuote({ ...input, currency: 'USD' })).error, 'quoteConflict')

    // A stale quote remains visible for correction, but the server enforces the
    // catalog minimum independently of locale, form fields and retail stock.
    const minimum = value => [{ key: 'minimumOrder', name: 'Minimum order', value }]
    await db.product.update({ where: { id: product.id }, data: {
      specifications: minimum('15000 pairs'),
      translations: { create: { locale: 'es', name: 'Guantes de prueba', status: 'PUBLISHED' } },
    } })
    const request = (locale, quantity) => ({
      ...input, locale, submissionId: undefined, items: [{ ...item, quantity, minimumQuantity: 1, isPair: false }],
    })
    for (const locale of ['en', 'fr', 'es']) {
      const [preview] = await getVisibleCommerceItems([item], locale)
      assert.deepEqual([preview.quantity, preview.minimumQuantity, preview.isPair], [3, 15000, true])
      assert.equal('specifications' in preview, false)
      assert.equal((await createQuote(request(locale, 14999))).error, 'unavailableItem')
    }
    assert.deepEqual((await createQuote(request('fr', 2147483648))).errors.form, ['unavailableItem'])
    assert.equal(await db.quote.count({ where: { email } }), 1)
    const valid = { ...request('es', 15000), submissionId: gloveId }
    const accepted = await createQuote(valid)
    assert.equal(accepted.success, true)
    const replay = await createQuote(valid)
    assert.equal(replay.quoteNumber, accepted.quoteNumber)
    const [pair] = replay.receipt.items
    assert.deepEqual([pair.name, pair.quantity, pair.minimumQuantity, pair.isPair], ['Guantes de prueba', 15000, 15000, true])
    await db.product.update({ where: { id: product.id }, data: { specifications: minimum('10000') } })
    assert.equal((await createQuote(request('en', 9999))).error, 'unavailableItem')
    const [plain] = (await createQuote(request('fr', 10000))).receipt.items
    assert.deepEqual([plain.quantity, plain.minimumQuantity, plain.isPair], [10000, 10000, false])

    const cart = await db.cart.create({ data: { sessionId: id, items: { create: { productId: product.id, quantity: 3 } } } })
    cartId = cart.id
    const form = new FormData()
    for (const [key, value] of Object.entries({ email, locale: 'fr', currency: 'EUR', exchangeRate: '140', total: '0.01', shippingName: 'A', shippingPhone: '001', province: 'QC', city: 'A', district: 'B', street: 'C' })) form.set(key, value)
    const submitted = await Promise.all([createOrder({}, form), createOrder({}, form)])
    assert.equal(submitted.filter(result => result.href?.pathname === '/checkout/success').length, 1)
    const order = await db.order.findFirstOrThrow({ where: { email }, include: { items: true } })
    assert.deepEqual([order.locale, order.currency, order.exchangeRate.toString(), order.subtotal.toString(), order.shippingFee.toString(), order.total.toString()], ['fr','EUR','0.81','30','8.1','38.1'])
    assert.equal(order.items[0].price.toString(), '10')
    assert.equal(await db.order.count({ where: { email } }), 1)
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: product.id } })).stock, 27)
    await db.productTranslation.updateMany({ where: { productId: product.id }, data: { status: 'DRAFT' } })
    assert.equal((await createQuote({ ...input, submissionId: randomUUID() })).error, 'unavailableItem')
    await db.cartItem.create({ data: { cartId, productId: product.id, quantity: 1 } })
    assert.equal((await createOrder({}, form)).error, 'unavailableItem')
    assert.equal(await db.cartItem.count({ where: { cartId } }), 1, 'rollback preserves a cart on publication/stock failure')
  } finally {
    await db.quote.deleteMany({ where: { email } })
    await db.order.deleteMany({ where: { email } })
    await db.cart.deleteMany({ where: { sessionId: id } })
    await db.product.deleteMany({ where: { slug: id } })
    await db.setting.deleteMany({ where: { key: { in: [settingsKey, quoteKey, 'quote_list_receipt.' + gloveId] } } })
    await db.$disconnect()
  }
})
