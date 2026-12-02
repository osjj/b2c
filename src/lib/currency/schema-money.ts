import type { AppLocale } from '@/i18n/routing'
import { getDefaultCurrency, type CurrencySettings } from './config'
import { convertMoneyUnits, type DecimalAmount } from './money'

/** Schema.org and Open Graph need a decimal amount without grouping, symbols or a decimal comma. */
export function getSchemaMoney(amountUsd: DecimalAmount, locale: AppLocale, settings: CurrencySettings) {
  const priceCurrency = getDefaultCurrency(locale)
  const decimals = settings.roundingDecimals
  const units = convertMoneyUnits(amountUsd, settings.rates[priceCurrency], decimals)
  const magnitude = units < 0 ? -units : units
  const digits = magnitude.toString().padStart(decimals + 1, '0')
  const decimal = (units < 0 ? '-' : '') + (decimals ? digits.slice(0, -decimals) + '.' + digits.slice(-decimals) : digits)
  const number = Number(decimal)
  // Preserve the legacy numerical offer where JSON numbers can express it exactly.
  const price = Number.isFinite(number) && convertMoneyUnits(number, 1, decimals) === units ? number : decimal
  return { price, priceCurrency }
}
