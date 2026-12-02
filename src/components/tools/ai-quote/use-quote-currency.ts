import { useCurrency } from '@/components/currency/CurrencyProvider'
import { formatMoney } from '@/lib/currency/money'

export function useQuoteCurrency() {
  const { locale, currency, settings } = useCurrency()
  const options = { locale, currency, rate: settings.rates[currency], roundingDecimals: settings.roundingDecimals }
  const display = (converted: number) => formatMoney(converted, { ...options, rate: 1 })
  return { options, display }
}
