'use client'
import { useTranslations } from 'next-intl'

import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { Minus, Plus, Trash2 } from 'lucide-react'
import type { CartItem as CartItemType } from '@/stores/cart'
import { Button } from '@/components/ui/button'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { chargeTotals, formatStoredMoney } from '@/lib/currency/commerce'

interface CartItemProps {
  item: CartItemType
  updateQuantity: (productId: string, quantity: number, variantId?: string) => Promise<void>
  removeItem: (productId: string, variantId?: string) => Promise<void>
}

export function CartItem({ item, updateQuantity, removeItem }: CartItemProps) {
  const t = useTranslations('Commerce')
  const { locale, currency, settings } = useCurrency()
  const rate = settings.rates[currency]
  const formatPrice = (charged: number) => formatStoredMoney(charged, locale, currency)

  const handleDecrease = () => {
    if (item.quantity > 1) {
      updateQuantity(item.productId, item.quantity - 1, item.variantId)
    }
  }

  const handleIncrease = () => {
    updateQuantity(item.productId, item.quantity + 1, item.variantId)
  }

  const handleRemove = () => {
    removeItem(item.productId, item.variantId)
  }

  return (
    <div className="flex gap-4 p-4">
      <div className="w-24 h-24 relative rounded-lg overflow-hidden bg-gray-100 shrink-0">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs"> {t('noImage')} </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <Link
          href={item.slug ? `/products/${item.slug}` : '/products'}
          className="font-medium hover:text-primary line-clamp-2"
        >
          {item.name}
        </Link>
        <p className="text-lg font-bold mt-1">
          {formatPrice(chargeTotals([item], rate).lines[0].price)}
        </p>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center border rounded-md">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleDecrease}
              disabled={item.quantity <= 1}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-10 text-center text-sm">{item.quantity}</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleIncrease}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-bold">
              {formatPrice(chargeTotals([item], rate).lines[0].total)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive"
              onClick={handleRemove}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
