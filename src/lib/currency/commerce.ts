import { z } from 'zod'
import { getDefaultCurrency, type Currency } from './config'
import { convertMoneyUnits, formatMoney } from './money'
import type { AppLocale } from '@/i18n/routing'

export const commerceSelectionSchema = z.object({
  locale: z.enum(['en', 'fr', 'es']).default('en'),
  currency: z.enum(['USD', 'EUR']).optional(),
}).transform(({ locale, currency }) => ({ locale, currency: currency ?? getDefaultCurrency(locale) }))

export type CommerceSelection = z.output<typeof commerceSelectionSchema>

export function chargeTotals(items: { price: number; quantity: number }[], rate: number) {
  let subtotalUnits = BigInt(0)
  let subtotalUsd = BigInt(0)
  const lines = items.map(({ price, quantity }) => {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new RangeError('Invalid quantity')
    const unit = convertMoneyUnits(price, rate)
    const total = unit * BigInt(quantity)
    subtotalUsd += convertMoneyUnits(price, 1) * BigInt(quantity)
    subtotalUnits += total
    return { price: Number(unit) / 100, total: Number(total) / 100 }
  })
  const shipping = subtotalUsd >= BigInt(10000) ? BigInt(0) : convertMoneyUnits(10, rate)
  if (subtotalUnits + shipping > BigInt('9999999999')) throw new RangeError('Order exceeds supported total')
  return { lines, subtotal: Number(subtotalUnits) / 100, shippingFee: Number(shipping) / 100, total: Number(subtotalUnits + shipping) / 100 }
}

/** Order and quote snapshots are already expressed in the currency chosen at capture. */
export function formatStoredMoney(amount: string | number, locale: AppLocale, currency: Currency | string = 'USD') {
  return formatMoney(amount, { locale, currency: currency === 'EUR' ? 'EUR' : 'USD', rate: 1 })
}
