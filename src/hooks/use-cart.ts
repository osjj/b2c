'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { updateCartItem, removeFromCart } from '@/actions/cart'
import { useCatalogItems } from './use-catalog-items'
import { useHydrated } from './use-hydrated'
import { useCartStore, type CartItem } from '@/stores/cart'

// Hook to avoid hydration mismatch
export function useCart() {
  const t = useTranslations('Commerce')
  const store = useCartStore()
  const { items, ready: isHydrated } = useCatalogItems(store.items, useHydrated(), 'cart')

  return {
    items,
    isOpen: store.isOpen,
    addItem: store.addItem,
    removeItem: async (productId: string, variantId?: string) => {
      try {
        await removeFromCart(productId, variantId)
        store.removeItem(productId, variantId)
      } catch {
        toast.error(t('unavailableItem'))
      }
    },
    updateQuantity: async (productId: string, quantity: number, variantId?: string) => {
      try {
        await updateCartItem(productId, quantity, variantId)
        store.updateQuantity(productId, quantity, variantId)
      } catch {
        toast.error(t('unavailableItem'))
      }
    },
    clearCart: store.clearCart,
    setCart: store.setCart,
    openCart: store.openCart,
    closeCart: store.closeCart,
    toggleCart: store.toggleCart,
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    totalPrice: items.reduce((total, item) => total + item.price * item.quantity, 0),
    isHydrated,
  }
}

export type { CartItem }
