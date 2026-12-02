'use client'
import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import Image from 'next/image'
import { ShoppingCart, X } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { chargeTotals, formatStoredMoney } from '@/lib/currency/commerce'

export function MiniCart() {
  const t = useTranslations('Commerce')
  const { locale, currency, settings } = useCurrency()
  const rate = settings.rates[currency]
  const formatPrice = (charged: number) => formatStoredMoney(charged, locale, currency)

  const { items, isOpen, openCart, closeCart, removeItem, totalItems } = useCart()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? openCart() : closeCart())}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-11 w-11 sm:h-9 sm:w-9">
          <ShoppingCart className="h-6 w-6 sm:h-5 sm:w-5" />
          {totalItems > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {totalItems > 99 ? '99+' : totalItems}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col">
        <SheetHeader>
          <SheetTitle>{t('cartCount', {count: totalItems})}</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <ShoppingCart className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">{t('yourCartIsEmpty')}</p>
            <Button asChild variant="link" onClick={closeCart}>
              <Link href="/products">{t('continueShopping')}</Link>
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4">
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
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-8 w-8"
                      onClick={() => removeItem(item.productId, item.variantId)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="pt-4 space-y-4">
              <Separator />
              <div className="flex justify-between font-bold">
                <span>{t('subtotal')}</span>
                <span>{formatPrice(chargeTotals(items, rate).subtotal)}</span>
              </div>
              <SheetFooter className="gap-2 sm:gap-2">
                <Button asChild variant="outline" className="flex-1" onClick={closeCart}>
                  <Link href="/cart">{t('viewCart')}</Link>
                </Button>
                <Button asChild className="flex-1" onClick={closeCart}>
                  <Link href="/checkout">{t('checkout')}</Link>
                </Button>
              </SheetFooter>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
