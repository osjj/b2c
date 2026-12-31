// Real form handlers and ADMIN actions, with isolated hooks/auth/provider doubles.
// No environment files, production database or outbound mail are used.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const nodeRequire = createRequire(import.meta.url)
const state = { authorized: true, reads: 0, deliveries: [], outboxLoads: 0, revalidations: 0, cacheFailure: false, deliveryStatus: 'sent', deliveryError: false, analyticsError: false, events: [] }
let slots = []
let hookIndex = 0
const jsx = (type, props, key) => ({ type, props: props ?? {}, key })
const react = {
  useId: () => 'fixture-id',
  useState(initial) {
    const index = hookIndex++
    if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial
    return [slots[index], (next) => { slots[index] = typeof next === 'function' ? next(slots[index]) : next }]
  },
  useRef(initial) {
    const index = hookIndex++
    if (!(index in slots)) slots[index] = { current: initial }
    return slots[index]
  },
  useEffect() {},
  useMemo: (work) => work(),
}
const mocks = {
  'next-intl': `const messages=require('rfq-test-state').messages; export const useLocale=()=> 'en', useTranslations=()=> (key,params={})=>messages[key]?.replace(/\\{(\\w+)\\}/g,(_,k)=>params[k]??'');`,
  '@/components/currency/CurrencyProvider': `export const useCurrency=()=>({locale:'en',currency:'USD',settings:{rates:{USD:1,EUR:0.92}}});`,
  react: 'const r=require("rfq-test-state").react; export const useId=r.useId,useState=r.useState,useRef=r.useRef,useEffect=r.useEffect,useMemo=r.useMemo;',
  'react/jsx-runtime': 'export const jsx=require("rfq-test-state").jsx,jsxs=jsx,Fragment="fragment";',
  '@radix-ui/react-dialog': 'export const Root="dialog",Trigger="trigger",Portal="portal",Overlay="overlay",Content="content",Title="title",Description="description",Close="close";',
  '@/lib/seo-links': 'export function readRecentAttributionSource(){return "procurement-checklist"}; export function clearRecentAttributionSource(){}',
  './useAnimatedDialog': 'export function useAnimatedDialog(){return {}}',
  './pointerPress': 'export const pointerPressHandlers={}',
  '@/lib/auth-utils': 'export async function requireAdmin(){if(!require("rfq-test-state").state.authorized)throw new Error("TEST_UNAUTHORIZED")}',
  '@/lib/quote-email-history': 'export const DEFAULT_QUOTE_EMAIL_HISTORY_PAGE_SIZE=20; export async function getQuoteEmailHistory(){require("rfq-test-state").state.reads++;return {items:[],pagination:{page:1,limit:20,total:0,totalPages:0}}}',
  '@/lib/quote-email-outbox': 'require("rfq-test-state").state.outboxLoads++; export async function deliverQuoteEmail(id,options){const state=require("rfq-test-state").state;state.deliveries.push({id,options});if(state.deliveryError)throw new Error("SECRET database/provider detail");return {id,status:state.deliveryStatus}}',
  'next/cache': 'export function revalidatePath(){const state=require("rfq-test-state").state;state.revalidations++;if(state.cacheFailure)throw new Error("SECRET cache detail")}',
  'next/navigation': 'export function useRouter(){return {refresh(){}}}',
  'next/link': 'export default "a";',
  '@/i18n/navigation': 'export const Link="a";',
  'next/image': 'export default "img";',
  '@/actions/quotes': 'export const createQuote=(data)=>require("rfq-test-state").state.createQuote(data);',
  '@/hooks/use-quote': 'export const useQuote=()=>require("rfq-test-state").state.quoteStore;',
  '@/lib/utils': 'export const cn=()=>"",formatPrice=String;',
  '@/components/ui/sheet': 'export const Sheet="sheet",SheetContent="content",SheetDescription="description",SheetHeader="header",SheetTitle="title",SheetTrigger="trigger";',
  '@/components/ui/input': 'export const Input="input";',
  '@/components/ui/label': 'export const Label="label";',
  '@/components/ui/textarea': 'export const Textarea="textarea";',
  'lucide-react': 'export const Eye="eye",RefreshCw="refresh",FileText="file",X="close",Send="send",Loader2="loader",Check="check";',
  '@/components/ui/badge': 'export const Badge="badge";',
  '@/components/ui/button': 'export const Button="button";',
  '@/components/ui/card': 'export const Card="card",CardContent="card-content",CardDescription="card-description",CardHeader="card-header",CardTitle="card-title";',
  '@/components/ui/dialog': 'export const Dialog="dialog",DialogContent="dialog-content",DialogDescription="dialog-description",DialogHeader="dialog-header",DialogTitle="dialog-title";',
  '@/components/ui/table': 'export const Table="table",TableBody="tbody",TableCell="td",TableHead="th",TableHeader="thead",TableRow="tr";',
  '@/components/ui/tabs': 'export const Tabs="tabs",TabsContent="tabs-content",TabsList="tabs-list",TabsTrigger="tabs-trigger";',
}
const built = await build({
  stdin: { contents: 'export { QuoteRequestForm, getQuoteCountryCodes } from "./src/modules/home-new/components/QuoteRequestForm";export { MiniQuote } from "./src/components/store/mini-quote";export * from "./src/actions/admin/quote-email-history";export { canRetryQuoteEmailNotification, quoteEmailNotificationLabel } from "./src/components/admin/quote-email-history-table";', resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, write: false, platform: 'node', format: 'cjs', packages: 'external', external: ['rfq-test-state'], jsx: 'automatic',
  plugins: [{ name: 'rfq-isolation', setup(plugin) {
    plugin.onResolve({ filter: /.*/ }, ({ path }) => path in mocks ? { path, namespace: 'mock' } : path.endsWith('.css') ? { path: 'css', namespace: 'mock' } : undefined)
    plugin.onLoad({ filter: /.*/, namespace: 'mock' }, ({ path }) => ({ contents: path === 'css' ? 'export default {}' : mocks[path], loader: 'js', resolveDir: process.cwd() }))
  } }],
})
const fixtureModule = { exports: {} }
new Function('require', 'module', 'exports', built.outputFiles[0].text)((name) => name === 'rfq-test-state' ? { state, react, jsx, messages: nodeRequire("../src/messages/en/commerce.json") } : nodeRequire(name), fixtureModule, fixtureModule.exports)
const frenchCodes = fixtureModule.exports.getQuoteCountryCodes('fr')
assert.deepEqual(frenchCodes.slice(0, 11).map(item => item.code), ['+33', '+32', '+41', '+1', '+212', '+213', '+216', '+221', '+225', '+237', '+243'])
assert.equal(frenchCodes.find(item => item.code === '+32').country, 'Belgique')
assert.equal(fixtureModule.exports.getQuoteCountryCodes('en').find(item => item.code === '+32').country, 'Belgium')
const { QuoteRequestForm, MiniQuote, getQuoteEmailHistory, retryQuoteEmailNotification, canRetryQuoteEmailNotification, quoteEmailNotificationLabel } = fixtureModule.exports
globalThis.window = {
  location: new URL('https://www.laifappe.com/quote?source=buyer@example.test'),
  dataLayer: {
    push(payload) {
      if (state.analyticsError) throw new Error('Analytics blocked')
      state.events.push(payload)
    },
  },
}
globalThis.document = { referrer: 'https://www.laifappe.com/blog/procurement-checklist?source=buyer@example.test' }
Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID } })

let formSource = 'Quote page'
function render() { hookIndex = 0; return QuoteRequestForm({ source: formSource }) }
function find(tree, predicate) {
  if (Array.isArray(tree)) return tree.flatMap((child) => find(child, predicate))
  if (!tree || typeof tree !== 'object') return []
  return [...(predicate(tree) ? [tree] : []), ...find(tree.props?.children, predicate)]
}
function change(name, value) {
  const [input] = find(render(), (node) => node.props.name === name)
  assert.ok(input, `Field ${name} exists`)
  input.props.onChange({ target: { value } })
}
const submit = () => render().props.onSubmit({ preventDefault() {} })
const calls = []
let nextResponse = 'lost'
globalThis.fetch = async (_url, options) => {
  calls.push(JSON.parse(options.body))
  if (nextResponse === 'lost') throw new Error('Simulated lost response after a potential save')
  if (nextResponse === 'invalid-json') return { ok: true, json: async () => { throw new Error('Invalid JSON') } }
  if (nextResponse === 'failure') return { ok: false, json: async () => ({ success: false, reason: 'Please retry.' }) }
  return { ok: true, json: async () => ({ success: true, inquiryId: calls.at(-1).submissionId, notificationStatus: 'pending' }) }
}

await submit()
assert.equal(calls.length, 0, 'Invalid/empty form does not attempt capture')
change('email', 'buyer@example.test')
change('message', 'Please quote 500 pairs of gloves.')
await submit()
assert.match(calls[0].submissionId, /^[0-9a-f-]{36}$/)
await submit()
assert.equal(calls[1].submissionId, calls[0].submissionId, 'Unknown outcome retries the same saved submission')
nextResponse = 'invalid-json'
await submit()
assert.equal(calls[2].submissionId, calls[0].submissionId, 'Malformed response preserves retry identity')
nextResponse = 'failure'
change('message', 'Please quote 1,000 pairs of gloves.')
await submit()
assert.notEqual(calls[3].submissionId, calls[0].submissionId, 'Changed content starts a new submission')
await submit()
assert.equal(calls[4].submissionId, calls[3].submissionId, 'Explicit error still preserves unchanged retry identity')
nextResponse = 'success'
await submit()
assert.equal(calls[5].submissionId, calls[3].submissionId)
assert.equal(state.events.length, 1, 'Only a confirmed fast RFQ is counted')
assert.equal(state.events[0].event, 'rfq_form_submit')
assert.equal(state.events[0].inquiry_id, calls[5].submissionId)
assert.equal(state.events[0].cta_source, 'other')
assert.ok(!('source' in state.events[0]))
assert.equal(calls[5].source, 'procurement-checklist', 'The saved record retains internal attribution')
assert.equal(state.events[0].page_location, 'https://www.laifappe.com/quote')
assert.doesNotMatch(JSON.stringify(state.events[0]), /buyer@example|Please quote|procurement-checklist/)
assert.ok(find(render(), (node) => node.props.children === 'Your request has been received. Our team will follow up with you.').length)
change('email', 'buyer@example.test')
change('message', 'Please quote 1,000 pairs of gloves.')
await submit()
assert.notEqual(calls[6].submissionId, calls[5].submissionId, 'A new inquiry after success receives a fresh ID')
state.analyticsError = true
change('email', 'buyer@example.test')
change('message', 'Please quote workwear.')
await submit()
assert.ok(find(render(), (node) => node.props.children === 'Your request has been received. Our team will follow up with you.').length, 'Broken analytics must preserve saved acceptance')
assert.equal(find(render(), (node) => typeof node.props.children === 'string' && node.props.children.includes('could not confirm receipt')).length, 0)
state.analyticsError = false

// A second same-frame click must not start a parallel request or duplicate analytics.
change('email', 'buyer@example.test')
change('message', 'Please quote rainwear.')
let release
globalThis.fetch = async (_url, options) => {
  calls.push(JSON.parse(options.body))
  await new Promise((resolve) => { release = resolve })
  return { ok: true, json: async () => ({ success: true }) }
}
const previousCalls = calls.length
const pending = submit()
await submit()
assert.equal(calls.length, previousCalls + 1)
release()
await pending

globalThis.fetch = async (_url, options) => {
  const submission = JSON.parse(options.body)
  calls.push(submission)
  return { ok: true, json: async () => ({ success: true, inquiryId: submission.submissionId }) }
}
for (const source of [
  'tool-size-guide', 'tool-footwear-size-allocation', 'tool-glove-marking-decoder',
  'page-wholesale-ppe', 'category-safety-rain-boots', 'tool-size-guide?buyer=private@example.test',
]) {
  formSource = source
  change('email', 'buyer@example.test')
  change('message', 'Please quote gloves.')
  await submit()
  assert.equal(calls.at(-1).source, source, 'The API receives the original RFQ source')
  assert.ok(!('cta_source' in calls.at(-1)))
  const event = state.events.at(-1)
  assert.equal(event.cta_source, source.includes('?') ? 'other' : source)
  assert.ok(!('source' in event))
  assert.doesNotMatch(JSON.stringify(event), /private@example|Please quote/)
}

slots = []
const savedQuotes = []
state.quoteStore = {
  items: [{ productId: 'glove', name: 'Glove', quantity: 8, price: 10 }],
  totalItems: 8, isHydrated: true, isOpen: true, clearQuote() {},
}
state.createQuote = async (quote) => {
  if (!quote.email) return { errors: { email: ['Email required'] } }
  savedQuotes.push(quote)
  return { success: true, quoteNumber: 'QT-TEST' }
}
function renderList() { hookIndex = 0; return MiniQuote() }
find(renderList(), (node) => Array.isArray(node.props.children) && node.props.children.includes('Request Quote'))[0].props.onClick()
const submitList = () => find(renderList(), (node) => node.type === 'form')[0].props.onSubmit({ preventDefault() {} })
const listEvents = () => state.events.filter((event) => event.event === 'quote_submit')
await submitList()
assert.equal(listEvents().length, 0)
find(renderList(), (node) => node.props.name === 'email')[0].props.onChange({ target: { name: 'email', value: 'buyer@example.test' } })
const notifications = []
globalThis.fetch = async (_url, options) => {
  notifications.push(JSON.parse(options.body))
  return { ok: notifications.length > 1, json: async () => ({ success: notifications.length > 1 }) }
}
await Promise.all([submitList(), submitList()])
assert.equal(savedQuotes.length, 1)
assert.equal(notifications.length, 1)
assert.equal(listEvents().length, 1, 'A persisted list counts even when its notification fails')
assert.equal(listEvents()[0].item_count, 8)
await submitList()
assert.equal(savedQuotes.length, 1, 'Notification retry reuses the saved quote')
assert.deepEqual(notifications[1], notifications[0])
assert.equal(listEvents().length, 1)

const inquiryId = randomUUID()
state.authorized = false
await assert.rejects(getQuoteEmailHistory(), /TEST_UNAUTHORIZED/)
await assert.rejects(retryQuoteEmailNotification(inquiryId), /TEST_UNAUTHORIZED/)
assert.equal(state.reads, 0, 'Unauthorized listing cannot read customer records')
assert.equal(state.outboxLoads, 0, 'Authorization precedes loading and accessing the outbox')
assert.equal(state.deliveries.length, 0)
state.authorized = true
assert.equal((await retryQuoteEmailNotification('legacy-id')).success, false)
assert.equal(state.deliveries.length, 0, 'Invalid IDs cannot call provider/outbox')
assert.equal((await retryQuoteEmailNotification(inquiryId)).success, true)
assert.deepEqual(state.deliveries[0], { id: inquiryId, options: { force: true } })
state.cacheFailure = true
assert.equal((await retryQuoteEmailNotification(inquiryId)).success, true, 'Cache failure does not erase a successful durable delivery result')
state.deliveryStatus = 'skipped'
assert.match((await retryQuoteEmailNotification(inquiryId)).reason, /already sent or is being processed/)
state.deliveryStatus = 'failed'
assert.equal((await retryQuoteEmailNotification(inquiryId)).success, false)
state.deliveryStatus = 'pending'
assert.equal((await retryQuoteEmailNotification(inquiryId)).success, false, 'An unsent notification must not report manual retry success')
state.deliveryError = true
assert.doesNotMatch(JSON.stringify(await retryQuoteEmailNotification(inquiryId)), /SECRET/)

const checkedAt = Date.parse('2026-11-12T04:00:00.000Z')
assert.equal(quoteEmailNotificationLabel({ notificationStatus: 'pending' }), 'Notification not sent')
assert.equal(quoteEmailNotificationLabel({ notificationStatus: 'failed' }), 'Notification failed; inquiry saved')
assert.equal(canRetryQuoteEmailNotification({ notificationStatus: 'pending' }, checkedAt), true)
assert.equal(canRetryQuoteEmailNotification({ notificationStatus: 'failed' }, checkedAt), true)
assert.equal(canRetryQuoteEmailNotification({ notificationStatus: 'sent' }, checkedAt), false)
assert.equal(canRetryQuoteEmailNotification({}, checkedAt), false, 'Legacy records have no resend control')
assert.equal(canRetryQuoteEmailNotification({ notificationStatus: 'sending', leaseUntil: '2026-11-12T04:05:00.000Z' }, checkedAt), false, 'An active notification lease cannot be manually interrupted')
assert.equal(canRetryQuoteEmailNotification({ notificationStatus: 'sending', leaseUntil: '2026-11-12T03:55:00.000Z' }, checkedAt), true, 'An expired notification lease permits explicit ADMIN retry')
assert.equal(canRetryQuoteEmailNotification({ notificationStatus: 'sending', leaseUntil: 'invalid' }, checkedAt), false)
process.stdout.write('Fast RFQ and quote-list UI/action checks passed, including single-count analytics, notification replay, ADMIN authorization and manual retries.\n')
