'use client'
import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import type { CartItem } from '@/stores/cart'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { convertMoneyUnits } from '@/lib/currency/money'
import { chargeTotals, formatStoredMoney } from '@/lib/currency/commerce'

export function CartSummary({ items, totalItems }: { items: CartItem[]; totalItems: number }) {
  const t = useTranslations('Commerce')
  const { locale, currency, settings } = useCurrency()
  const rate = settings.rates[currency]
  const formatPrice = (charged: number) => formatStoredMoney(charged, locale, currency)

  const { subtotal: totalPrice, shippingFee, total } = chargeTotals(items, rate)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('orderSummary')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t('subtotal68ba')}{totalItems} {t('items91a9')}</span>
          <span>{formatPrice(totalPrice)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t('shipping')}</span>
          <span>
            {shippingFee === 0 ? (
              <span className="text-green-600">{t('free')}</span>
            ) : (
              formatPrice(shippingFee)
            )}
          </span>
        </div>
        {shippingFee > 0 && (
          <p className="text-sm text-muted-foreground"> {t('freeShippingThreshold', { amount: formatPrice(Number(convertMoneyUnits(100, rate)) / 100) })} </p>
        )}
        <Separator />
        <div className="flex justify-between text-lg font-bold">
          <span>{t('total')}</span>
          <span>{formatPrice(total)}</span>
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full" size="lg">
          <Link href="/checkout">{t('proceedToCheckout')}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
