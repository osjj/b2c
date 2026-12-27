import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MAX_QUOTE_QUANTITY, type QuoteMinimum } from '@/lib/quote-quantity'

export interface QuoteItem extends Partial<QuoteMinimum> {
  productId: string
  variantId?: string
  name: string
  price: number
  image: string
  quantity: number
  sku?: string
  tierLabel?: string  // 例如 "11-50件阶梯价"
}

interface QuoteStore {
  items: QuoteItem[]
  isOpen: boolean

  // Actions
  addItem: (item: QuoteItem) => boolean
  removeItem: (productId: string, variantId?: string) => void
  updateQuantity: (productId: string, quantity: number, variantId?: string) => void
  clearQuote: () => void
  setQuote: (items: QuoteItem[]) => void
  openQuote: () => void
  closeQuote: () => void
  toggleQuote: () => void

  // Computed
  getTotalItems: () => number
}

export const useQuoteStore = create<QuoteStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (item) => {
        if (!Number.isInteger(item.quantity) || item.quantity < 1) return false
        const items = get().items
        const existing = items.find(row => row.productId === item.productId && row.variantId === item.variantId)
        const quantity = (existing?.quantity ?? 0) + item.quantity
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUOTE_QUANTITY) return false

        set({
          items: existing
            ? items.map(row => row === existing ? { ...row, quantity } : row)
            : [...items, item],
        })
        return true
      },

      removeItem: (productId, variantId) => {
        set((state) => ({
          items: state.items.filter(
            (item) => !(item.productId === productId && item.variantId === variantId)
          ),
        }))
      },

      updateQuantity: (productId, quantity, variantId) => {
        if (!Number.isInteger(quantity) || quantity > MAX_QUOTE_QUANTITY) return
        if (quantity <= 0) {
          get().removeItem(productId, variantId)
          return
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId && item.variantId === variantId
              ? { ...item, quantity }
              : item
          ),
        }))
      },

      clearQuote: () => set({ items: [] }),

      setQuote: (items) => set({ items }),

      openQuote: () => set({ isOpen: true }),

      closeQuote: () => set({ isOpen: false }),

      toggleQuote: () => set((state) => ({ isOpen: !state.isOpen })),

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },
    }),
    {
      name: 'quote-storage',
      partialize: (state) => ({ items: state.items }),
    }
  )
)
