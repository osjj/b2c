import type { Currency } from './currency/config'
import { convertMoneyUnits } from './currency/money'
import { fillToolMessage, getToolCopy } from './tool-copy'
import type { Locale } from '@/i18n/routing'
import type { ProductSearchResult } from './vector-search'
import type { AiQuoteSelection, QuoteItem } from '@/types/ai-quote'

export function buildQuoteItemsFromSelections(
  selections: AiQuoteSelection[],
  candidates: ProductSearchResult[],
  locale: Locale = 'en',
): QuoteItem[] {
  const productMap = new Map(candidates.map((candidate) => [candidate.id, candidate]))
  const mergedSelections = new Map<string, AiQuoteSelection>()

  for (const selection of selections) {
    if (!selection || !productMap.has(selection.productId)) continue

    const quantity = Number.isFinite(selection.quantity)
      ? Math.max(1, Math.round(selection.quantity))
      : 1
    const existing = mergedSelections.get(selection.productId)

    mergedSelections.set(selection.productId, {
      productId: selection.productId,
      quantity: (existing?.quantity ?? 0) + quantity,
      reason: (typeof selection.reason === 'string' && selection.reason.trim()) || existing?.reason || (
        locale === 'fr' ? 'Recommandé pour cette demande' : locale === 'es' ? 'Recomendado para esta solicitud' : 'AI Recommended'
      ),
    })
  }

  return [...mergedSelections.values()].map((selection) => {
    const product = productMap.get(selection.productId)!

    return {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      price: product.price,
      quantity: selection.quantity,
      reason: selection.reason,
      image: product.image,
    }
  })
}

export function calculateQuoteTotal(items: QuoteItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0)
}

export type QuoteDisplayOptions = { locale: Locale; currency: Currency; rate: number; roundingDecimals: number }
const defaultOptions: QuoteDisplayOptions = { locale: 'en', currency: 'USD', rate: 1, roundingDecimals: 2 }

/** Round the unit price once; displayed and exported line totals equal unit price times quantity. */
export function priceQuote(items: QuoteItem[], options: QuoteDisplayOptions = defaultOptions) {
  const factor = 10 ** options.roundingDecimals
  let total = BigInt(0)
  const lines = items.map(item => {
    const unit = convertMoneyUnits(item.price, options.rate, options.roundingDecimals)
    const amount = unit * BigInt(item.quantity)
    total += amount
    return { unitPrice: Number(unit) / factor, subtotal: Number(amount) / factor }
  })
  return { lines, total: Number(total) / factor }
}

export function buildQuoteSheetRows(items: QuoteItem[], date: string, options = defaultOptions) {
  const { labels } = getToolCopy(options.locale)
  const { lines, total } = priceQuote(items, options)
  return [
    [labels.aiQuoteSheet],
    [fillToolMessage(labels.generatedValue, date)],
    [],
    [labels.product, 'SKU', `${labels.unitPrice} (${options.currency})`, labels.qty, `${labels.subtotal} (${options.currency})`, labels.reason],
    ...items.map((item, index) => [
      item.name, item.sku ?? '-', lines[index].unitPrice, item.quantity, lines[index].subtotal, item.reason,
    ]),
    [],
    ['', '', '', labels.total, total],
  ]
}

export function buildQuotePdfRows(items: QuoteItem[], options = defaultOptions) {
  const { lines } = priceQuote(items, options)
  const number = new Intl.NumberFormat(options.locale, {
    useGrouping: false, minimumFractionDigits: options.roundingDecimals, maximumFractionDigits: options.roundingDecimals,
  })
  return items.map((item, index) => [
    item.name, item.sku ?? '-', number.format(lines[index].unitPrice), String(item.quantity), number.format(lines[index].subtotal),
  ])
}
