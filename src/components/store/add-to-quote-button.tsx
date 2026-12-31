'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRef, useState } from 'react'
import { FileText, Check } from 'lucide-react'
import { getVisibleCommerceItems } from '@/actions/quotes'
import { Button } from '@/components/ui/button'
import { trackBusinessEvent } from '@/lib/analytics-events'
import { MAX_QUOTE_QUANTITY } from '@/lib/quote-quantity'
import { useQuoteStore } from '@/stores/quote'

interface AddToQuoteButtonProps extends Omit<React.ComponentProps<typeof Button>, 'onClick'> {
  productId: string
  quantity?: number
  resolveMinimum?: boolean
  productName?: string
  productPrice?: number
  productImage?: string
  sku?: string
  variantId?: string
  tierLabel?: string
}

export function AddToQuoteButton({
  productId,
  quantity = 1,
  resolveMinimum = false,
  productName,
  productPrice,
  productImage,
  sku,
  variantId,
  tierLabel,
  children,
  ...props
}: AddToQuoteButtonProps) {
  const locale = useLocale()
  const t = useTranslations('Commerce')

  const pending = useRef(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [isAdded, setIsAdded] = useState(false)
  const addItem = useQuoteStore((state) => state.addItem)
  const openQuote = useQuoteStore((state) => state.openQuote)

  const handleAddToQuote = async () => {
    if (pending.current || !productName || productPrice === undefined) return
    setError('')
    setIsAdded(false)
    let amount = quantity
    if (resolveMinimum) {
      pending.current = true
      setIsLoading(true)
      try {
        const [item] = await getVisibleCommerceItems([{ productId, variantId, quantity: 1 }], locale)
        if (!item) return setError(t('unavailableItem'))
        amount = Math.max(quantity, item.minimumQuantity ?? 1)
      } catch {
        return setError(t('quoteMinimumLookupFailed'))
      } finally {
        pending.current = false
        setIsLoading(false)
      }
    }

    const added = addItem({
      productId, variantId, name: productName, price: productPrice, image: productImage || '',
      quantity: amount, sku, tierLabel,
    })
    if (!added) return setError(t('quoteQuantityLimit', { limit: MAX_QUOTE_QUANTITY }))
    openQuote()
    trackBusinessEvent({
      event: 'add_to_quote',
      item_id: productId,
      item_name: productName,
      item_sku: sku,
      quantity: amount,
      cta_source: 'product_add_to_quote',
    })
    setIsAdded(true)
    setTimeout(() => setIsAdded(false), 2000)
  }

  return (
    <>
      <Button {...props} onClick={handleAddToQuote} disabled={props.disabled || isLoading} aria-busy={isLoading}>
        {isLoading ? t('loading') : isAdded ? (
          <><Check className="h-4 w-4 mr-2" /> {t('added')}</>
        ) : (
          <>
            <FileText className="h-4 w-4 mr-2" />
            {children || t('addToQuote')}
          </>
        )}
      </Button>
      {error && <p role="alert" className="px-2 pb-2 text-sm text-destructive">{error}</p>}
    </>
  )
}
