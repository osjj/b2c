import type { AppLocale } from '@/i18n/routing'

export type Currency = 'USD' | 'EUR'

export type CurrencySettings = {
  baseCurrency: 'USD'
  rates: { USD: 1; EUR: number }
  roundingDecimals: number
}

export const defaultCurrencySettings: CurrencySettings = {
  baseCurrency: 'USD',
  rates: { USD: 1, EUR: 0.92 },
  roundingDecimals: 2,
}

export const currencyPreferenceKey = 'laifappe_currency'

export function getDefaultCurrency(locale: AppLocale): Currency {
  return locale === 'fr' ? 'EUR' : 'USD'
}

export function isCurrency(value: unknown): value is Currency {
  return value === 'USD' || value === 'EUR'
}
