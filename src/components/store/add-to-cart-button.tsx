'use client'
import { useLocale, useTranslations } from 'next-intl'


import { useState } from 'react'
import { ShoppingBag, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { addToCart } from '@/actions/cart'
import { useCartStore } from '@/stores/cart'

interface AddToCartButtonProps extends Omit<React.ComponentProps<typeof Button>, 'onClick'> {
  productId: string
  quantity?: number
  productName?: string
  productPrice?: number
  productImage?: string
  variantId?: string
}

export function AddToCartButton({
  productId,
  quantity = 1,
  productName,
  productPrice,
  productImage,
  variantId,
  children,
  ...props
}: AddToCartButtonProps) {
  const locale = useLocale()
  const t = useTranslations('Commerce')

  const [isLoading, setIsLoading] = useState(false)
  const [isAdded, setIsAdded] = useState(false)
  const addItem = useCartStore((state) => state.addItem)
  const openCart = useCartStore((state) => state.openCart)

  const handleAddToCart = async () => {
    setIsLoading(true)
    try {
      await addToCart(productId, quantity, variantId, locale)
      if (productName && productPrice !== undefined) {
        addItem({
          productId,
          variantId,
          name: productName,
          price: productPrice,
          image: productImage || '',
          quantity,
        })
        openCart()
      }

      setIsAdded(true)
      setTimeout(() => setIsAdded(false), 2000)
    } catch (error) {
      console.error('Failed to add to cart:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Button onClick={handleAddToCart} disabled={isLoading} {...props}>
      {isAdded ? (
        <>
          <Check className="h-4 w-4 mr-2" /> {t('added')} </>
      ) : (
        <>
          <ShoppingBag className="h-4 w-4 mr-2" />
          {children || t('addToCart')}
        </>
      )}
    </Button>
  )
}
