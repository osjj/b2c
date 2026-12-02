'use client'

import { formatMoney, type DecimalAmount } from '@/lib/currency/money'
import { useCurrency } from './CurrencyProvider'

export function PriceDisplay({ amountUsd, quantity, className }: { amountUsd: DecimalAmount; quantity?: number; className?: string }) {
  const { locale, currency, settings } = useCurrency()
  return (
    <span className={className}>
      {formatMoney(amountUsd, {
        locale, currency, rate: settings.rates[currency], roundingDecimals: settings.roundingDecimals, quantity,
      })}
    </span>
  )
}
