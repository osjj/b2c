'use client'

import { useCatalogItems } from './use-catalog-items'
import { useHydrated } from './use-hydrated'
import { useQuoteStore, type QuoteItem } from '@/stores/quote'

// Hook to avoid hydration mismatch
export function useQuote() {
  const store = useQuoteStore()
  const { items, ready: isHydrated } = useCatalogItems(store.items, useHydrated(), 'quote')

  return {
    items: items as QuoteItem[],
    isOpen: store.isOpen,
    addItem: store.addItem,
    removeItem: store.removeItem,
    updateQuantity: store.updateQuantity,
    clearQuote: store.clearQuote,
    setQuote: store.setQuote,
    openQuote: store.openQuote,
    closeQuote: store.closeQuote,
    toggleQuote: store.toggleQuote,
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    isHydrated,
  }
}

export type { QuoteItem }
