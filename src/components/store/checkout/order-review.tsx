'use client'
import { useTranslations } from 'next-intl'

import Image from 'next/image'
import { type CartItem } from '@/stores/cart'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { chargeTotals, formatStoredMoney } from '@/lib/currency/commerce'

interface OrderReviewProps {
  items: CartItem[]
}

export function OrderReview({ items }: OrderReviewProps) {
  const t = useTranslations('Commerce')
  const { locale, currency, settings } = useCurrency()
  const rate = settings.rates[currency]
  const formatPrice = (charged: number) => formatStoredMoney(charged, locale, currency)

  return (
    <div className="space-y-3 max-h-64 overflow-y-auto">
      {items.map((item) => (
        <div
          key={`${item.productId}-${item.variantId || ''}`}
          className="flex gap-3"
        >
          <div className="w-16 h-16 relative rounded overflow-hidden bg-gray-100 shrink-0">
            {item.image ? (
              <Image
                src={item.image}
                alt={item.name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground"> {t('noImg')} </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm line-clamp-2">{item.name}</p>
            <p className="text-sm text-muted-foreground">
              {item.quantity} {t('x')} {formatPrice(chargeTotals([item], rate).lines[0].price)}
            </p>
          </div>
          <div className="text-sm font-medium">
            {formatPrice(chargeTotals([item], rate).lines[0].total)}
          </div>
        </div>
      ))}
    </div>
  )
}
