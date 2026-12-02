import type { AppLocale } from '@/i18n/routing'
import { defaultCurrencySettings, type Currency } from './config'

export type DecimalAmount = string | number

type MoneyFormatOptions = {
  locale: AppLocale
  currency: Currency
  rate: DecimalAmount
  roundingDecimals?: number
  quantity?: number
}

function decimalParts(value: DecimalAmount) {
  const text = String(value).trim()
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(text)
  if (!match || !(match[2] || match[3]) || text.length > 1024) {
    throw new RangeError('Expected a finite decimal amount')
  }
  const [, sign, integer, fraction = '', exponent = '0'] = match
  if (Math.abs(Number(exponent)) > 1024) throw new RangeError('Decimal exponent is too large')
  return {
    units: BigInt(sign + integer + fraction),
    scale: fraction.length - Number(exponent),
  }
}

/** Convert once in integer minor units. Decimal strings retain the database precision. */
export function convertMoneyUnits(amountUsd: DecimalAmount, rate: DecimalAmount, roundingDecimals = 2): bigint {
  if (!Number.isInteger(roundingDecimals) || roundingDecimals < 0 || roundingDecimals > 20) {
    throw new RangeError('Currency rounding must use 0–20 decimal places')
  }
  const amount = decimalParts(amountUsd)
  const exchange = decimalParts(rate)
  if (exchange.units <= BigInt(0)) throw new RangeError('Exchange rate must be positive')

  // Multiply whole significands, then round once, half away from zero, to display units.
  const negative = amount.units < BigInt(0)
  const product = (negative ? -amount.units : amount.units) * exchange.units
  const shift = amount.scale + exchange.scale - roundingDecimals
  const factor = BigInt(10) ** BigInt(Math.abs(shift))
  const units = shift > 0 ? (product + factor / BigInt(2)) / factor : product * factor
  return negative ? -units : units
}

export function formatMoney(amountUsd: DecimalAmount, {
  locale, currency, rate, roundingDecimals = defaultCurrencySettings.roundingDecimals, quantity = 1,
}: MoneyFormatOptions): string {
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new RangeError('Invalid quantity')
  const signedUnits = convertMoneyUnits(amountUsd, rate, roundingDecimals) * BigInt(quantity)
  const negative = signedUnits < BigInt(0)
  const units = negative ? -signedUnits : signedUnits
  const displayFactor = BigInt(10) ** BigInt(roundingDecimals)
  const whole = units / displayFactor
  const fraction = (units % displayFactor).toString().padStart(roundingDecimals, '0')
  // Supply a signed zero to Intl when a negative amount rounds to less than one unit.
  const signedWhole = negative && units > BigInt(0) ? (whole === BigInt(0) ? -0 : -whole) : whole
  return new Intl.NumberFormat(locale, {
    style: 'currency', currency,
    minimumFractionDigits: roundingDecimals, maximumFractionDigits: roundingDecimals,
  }).formatToParts(signedWhole).map(part => part.type === 'fraction' ? fraction : part.value).join('')
}
