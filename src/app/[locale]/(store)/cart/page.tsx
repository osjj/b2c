'use client'
import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { ShoppingBag, ArrowRight } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'
import { CartItem } from '@/components/store/cart-item'
import { CartSummary } from '@/components/store/cart-summary'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import styles from '../../customer-pages.module.css'

export default function CartPage() {
  const t = useTranslations('Commerce')

  const { items, isHydrated, totalItems, updateQuantity, removeItem } = useCart()

  if (!isHydrated) {
    return <CartPageSkeleton />
  }

  if (items.length === 0) {
    return (
      <div className="container py-16">
        <div className={`max-w-md mx-auto text-center ${styles.centered}`}>
          <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">{t('yourCartIsEmpty')}</h1>
          <p className="text-muted-foreground mb-6"> {t('looksLikeYouHavenTAddedAnythingTo')} </p>
          <Button asChild>
            <Link href="/products"> {t('continueShopping')} <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-8"> {t('cartCount', {count: totalItems})}
      </h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className={`divide-y ${styles.panel}`}>
            {items.map((item) => (
              <CartItem
                key={`${item.productId}-${item.variantId || ''}`}
                item={item} removeItem={removeItem} updateQuantity={updateQuantity}
              />
            ))}
          </div>

          <div className="mt-6">
            <Link
              href="/products"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            > {t('continueShopping')} </Link>
          </div>
        </div>

        <div className="lg:col-span-1">
          <CartSummary items={items} totalItems={totalItems} />
        </div>
      </div>
    </div>
  )
}

function CartPageSkeleton() {
  return (
    <div className="container py-8">
      <Skeleton className="h-8 w-48 mb-8" />
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-4 p-4 border rounded-lg">
              <Skeleton className="w-24 h-24 rounded" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-8 w-32" />
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-1">
          <Skeleton className="h-64 rounded-lg" />
        </div>
      </div>
    </div>
  )
}
