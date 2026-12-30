'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, FileText, Lightbulb } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, formatPrice } from '@/lib/utils'
import { calculateTierPrice, getNextTierHint, type PriceTier } from '@/lib/pricing'
import { PriceDisplay } from '@/components/currency/PriceDisplay'
import { PriceTiersTable } from './price-tiers-table'
import { QuantitySelector } from './quantity-selector'
import type { QuoteMinimum } from '@/lib/quote-quantity'
import { AddToQuoteButton } from './add-to-quote-button'
import { AddToCartButton } from './add-to-cart-button'
import styles from './product-detail.module.css'

type ProductVariantOptionValue = string | number | boolean | null

export interface B2BProductVariant {
  id: string
  name: string
  sku: string
  price: number
  stock: number
  options: Record<string, ProductVariantOptionValue>
  displayOptions?: Record<string, ProductVariantOptionValue>
  optionLabels?: Record<string, string>
}

interface B2BProductActionsProps {
  productId: string
  productName: string
  productImage?: string
  sku?: string
  defaultPrice: number
  priceTiers: PriceTier[]
  quoteMinimum?: QuoteMinimum | null
  variants?: B2BProductVariant[]
  children?: ReactNode
  className?: string
  preview?: boolean
  catalog?: boolean
  cart?: boolean
  summary?: ReactNode
}

const OPTION_LABELS = ['color', 'size', 'fit', 'style', 'material', 'weightRange'] as const

const OPTION_KEY_ORDER = ['color', 'style', 'size', 'material', 'fit', 'weightRange']

function formatOptionKey(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function optionValueToString(value: ProductVariantOptionValue) {
  return value === null ? '' : String(value)
}

function getVariantSelection(
  variant: B2BProductVariant | undefined,
  optionKeys: string[]
) {
  if (!variant) return {}

  return optionKeys.reduce<Record<string, string>>((selection, key) => {
    const value = optionValueToString(variant.options[key] ?? null)
    if (value) {
      selection[key] = value
    }
    return selection
  }, {})
}

export function B2BProductActions({
  productId,
  productName,
  productImage,
  sku,
  defaultPrice,
  priceTiers,
  quoteMinimum,
  variants = [],
  children,
  className,
  preview = false,
  catalog = false,
  cart = false,
  summary,
}: B2BProductActionsProps) {
  const t = useTranslations('Catalog')
  const variantOptions = useMemo(
    () => variants.filter((variant) => Object.keys(variant.options).length > 0),
    [variants]
  )
  const optionKeys = useMemo(() => {
    const keys = new Set<string>()
    variantOptions.forEach((variant) => {
      Object.entries(variant.options).forEach(([key, value]) => {
        if (optionValueToString(value).length > 0) {
          keys.add(key)
        }
      })
    })
    return Array.from(keys).sort((a, b) => {
      const aIndex = OPTION_KEY_ORDER.indexOf(a)
      const bIndex = OPTION_KEY_ORDER.indexOf(b)
      if (aIndex === -1 && bIndex === -1) {
        return a.localeCompare(b)
      }
      if (aIndex === -1) return 1
      if (bIndex === -1) return -1
      return aIndex - bIndex
    })
  }, [variantOptions])
  const hasVariants = variantOptions.length > 0 && optionKeys.length > 0
  const initialVariant = useMemo(
    () => variantOptions.find((variant) => variant.stock > 0) || variantOptions[0],
    [variantOptions]
  )
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({})
  const fallbackSelectedOptions = useMemo(
    () => getVariantSelection(initialVariant, optionKeys),
    [initialVariant, optionKeys]
  )
  const effectiveSelectedOptions = hasVariants
    && optionKeys.every((key) => selectedOptions[key])
    ? selectedOptions
    : fallbackSelectedOptions

  const optionValuesByKey = useMemo(() => {
    return optionKeys.map((key) => {
      const values = new Map<string, string>()
      variantOptions.forEach((variant) => {
        const value = optionValueToString(variant.options[key] ?? null)
        if (value) {
          const label = optionValueToString(variant.displayOptions?.[key] ?? null)
          values.set(value, label || values.get(value) || value)
        }
      })
      const knownKey = OPTION_LABELS.find(option => option === key)
      const fallbackLabel = knownKey ? t(`optionLabels.${knownKey}`) : formatOptionKey(key)
      const label = variantOptions.find(variant => variant.optionLabels?.[key])?.optionLabels?.[key] ?? fallbackLabel
      return { key, label, values: [...values.entries()] }
    })
  }, [optionKeys, variantOptions, t])

  const selectedVariant = useMemo(() => {
    if (!hasVariants) return undefined

    return variantOptions.find((variant) => (
      optionKeys.every((key) => (
        optionValueToString(variant.options[key] ?? null) === effectiveSelectedOptions[key]
      ))
    )) || initialVariant
  }, [effectiveSelectedOptions, hasVariants, initialVariant, optionKeys, variantOptions])

  const activeDefaultPrice = selectedVariant?.price ?? defaultPrice
  const activePriceTiers = useMemo(
    () => {
      const variantPriceOffset = activeDefaultPrice - defaultPrice
      return priceTiers.map((tier) => ({
        ...tier,
        // Variants have one base price, so apply their difference consistently
        // without discarding the product's volume-pricing discount structure.
        price: Math.max(0, tier.price + variantPriceOffset),
      }))
    },
    [activeDefaultPrice, defaultPrice, priceTiers]
  )
  const sortedPriceTiers = useMemo(
    () => [...activePriceTiers].sort((a, b) => a.minQuantity - b.minQuantity),
    [activePriceTiers]
  )
  const minimumQuantity = Math.max(quoteMinimum?.minimumQuantity ?? 1, sortedPriceTiers[0]?.minQuantity ?? 1)
  const [quantity, setQuantity] = useState(minimumQuantity)
  const selectedQuantity = Math.max(quantity, minimumQuantity)

  const currentPrice = calculateTierPrice(activePriceTiers, selectedQuantity, activeDefaultPrice)
  const nextTierHint = getNextTierHint(activePriceTiers, selectedQuantity, activeDefaultPrice)

  const isOptionAvailable = (key: string, value: string) => (
    variantOptions.some((variant) => (
      optionKeys.every((optionKey) => {
        const variantValue = optionValueToString(variant.options[optionKey] ?? null)
        if (optionKey === key) {
          return variantValue === value
        }
        return !effectiveSelectedOptions[optionKey] || variantValue === effectiveSelectedOptions[optionKey]
      })
    ))
  )

  const handleOptionChange = (key: string, value: string) => {
    setSelectedOptions((currentSelection) => {
      const completeSelection = optionKeys.every((optionKey) => currentSelection[optionKey])
        ? currentSelection
        : fallbackSelectedOptions
      const nextSelection = { ...completeSelection, [key]: value }
      const hasExactVariant = variantOptions.some((variant) => (
        optionKeys.every((optionKey) => (
          optionValueToString(variant.options[optionKey] ?? null) === nextSelection[optionKey]
        ))
      ))

      if (hasExactVariant) {
        return nextSelection
      }

      const fallbackVariant = variantOptions.find((variant) => (
        optionValueToString(variant.options[key] ?? null) === value
      ))
      return getVariantSelection(fallbackVariant, optionKeys)
    })
  }

  const getCurrentTierLabel = () => {
    if (sortedPriceTiers.length === 0) return undefined
    for (const tier of sortedPriceTiers) {
      if (
        selectedQuantity >= tier.minQuantity
        && (tier.maxQuantity === null || selectedQuantity <= tier.maxQuantity)
      ) {
        if (quoteMinimum?.isPair) {
          const band = tier.maxQuantity === null ? `${tier.minQuantity}+` : `${tier.minQuantity}-${tier.maxQuantity}`
          return `${band} ${t('pairs')}`
        }
        return tier.maxQuantity === null
          ? t('tieredPriceForArg1Units', { arg1: tier.minQuantity })
          : t('tieredPriceForArg1Arg2Units', { arg1: tier.minQuantity, arg2: tier.maxQuantity })
      }
    }
    return undefined
  }

  const hasPanelHeader = Boolean(children) && !catalog
  const panelRef = useRef<HTMLDivElement>(null)
  const [panelMaxHeight, setPanelMaxHeight] = useState<number | undefined>()

  useEffect(() => {
    if (!hasPanelHeader) return

    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    let frameId = 0

    const updatePanelHeight = () => {
      if (!mediaQuery.matches || !panelRef.current) {
        setPanelMaxHeight(undefined)
        return
      }

      const panelTop = panelRef.current.getBoundingClientRect().top
      const viewportGap = 8
      setPanelMaxHeight(Math.max(0, Math.floor(window.innerHeight - panelTop - viewportGap)))
    }

    const scheduleUpdate = () => {
      if (frameId) return
      frameId = window.requestAnimationFrame(() => {
        frameId = 0
        updatePanelHeight()
      })
    }

    updatePanelHeight()
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    mediaQuery.addEventListener('change', scheduleUpdate)

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId)
      }
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('scroll', scheduleUpdate)
      mediaQuery.removeEventListener('change', scheduleUpdate)
    }
  }, [hasPanelHeader])

  const displayPrice = (usd: number, quantity = 1) => preview ? formatPrice(usd * quantity) : <PriceDisplay amountUsd={usd} quantity={quantity} />
  const isPair = quoteMinimum?.isPair
  const quantityLabel = isPair ? `${t('quantity')} (${t('pairs')})` : t('quantity')
  const tierHint = nextTierHint && (
    <p>{t('add')} <strong>{nextTierHint.quantityNeeded}</strong>{' '}
      {isPair ? t('morePairsToUnlock', { count: nextTierHint.quantityNeeded }) : t('moreUnitsToUnlock')}{' '}
      <strong>{displayPrice(nextTierHint.nextPrice)}/{isPair ? t('pair') : t('unit')}</strong> {t('andSave')}{' '}
      {nextTierHint.savingsPercent}%.
    </p>
  )
  const pricingTable = priceTiers.length > 0 && (
    <PriceTiersTable
      displayPrice={displayPrice}
      tiers={activePriceTiers}
      isPair={isPair}
      currentQuantity={selectedQuantity}
      defaultPrice={activeDefaultPrice}
    />
  )

  return (
    <div
      ref={panelRef}
      style={hasPanelHeader && panelMaxHeight !== undefined ? { maxHeight: panelMaxHeight } : undefined}
      className={cn(
        hasPanelHeader && 'lg:flex lg:max-h-[calc(100dvh-7rem)] lg:flex-col',
        catalog ? styles.orderPanel : !hasPanelHeader && 'space-y-6',
        className
      )}
    >
      <div
        className={cn(
          catalog ? styles.orderControls : 'space-y-6',
          hasPanelHeader && 'lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-4 lg:pr-2 lg:[scrollbar-color:rgba(203,213,225,0.5)_transparent] lg:[scrollbar-width:thin] lg:[&::-webkit-scrollbar]:w-1 lg:[&::-webkit-scrollbar-thumb]:rounded-full lg:[&::-webkit-scrollbar-thumb]:bg-slate-300/40 lg:[&::-webkit-scrollbar-thumb:hover]:bg-slate-300/60 lg:[&::-webkit-scrollbar-track]:bg-transparent'
        )}
      >
        {children}

        {!catalog && pricingTable && (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('bulkPricing')}</p>
            {pricingTable}
          </div>
        )}

        {hasVariants && (
          <div className={catalog ? undefined : 'space-y-4'}>
            {optionValuesByKey.map(({ key, label, values }) => (
              <div
                key={key}
                role="group"
                aria-label={label}
                className={catalog ? styles.optionRow : 'space-y-2'}
              >
                <p className={catalog ? styles.optionLabel : 'text-sm font-medium'}>{label}</p>
                <div className={cn('flex flex-wrap', catalog ? 'gap-1.5' : 'gap-2')}>
                  {values.map(([value, label]) => {
                    const isSelected = effectiveSelectedOptions[key] === value
                    const isAvailable = isOptionAvailable(key, value)
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={!isAvailable}
                        onClick={() => handleOptionChange(key, value)}
                        className={cn(
                          catalog
                            ? styles.option
                            : cn(
                                'min-h-11 rounded-md border px-3 py-2 text-sm font-medium transition-colors [-webkit-tap-highlight-color:transparent]',
                                isSelected
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border bg-background hover:border-primary/60 hover:bg-muted',
                                !isAvailable && 'cursor-not-allowed opacity-40 hover:border-border hover:bg-background'
                              )
                        )}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

          </div>
        )}

        {/* Quantity selector */}
        <div className={catalog ? cn(styles.optionRow, styles.quantityRow) : 'space-y-2'}>
          <p className={catalog ? styles.optionLabel : 'text-sm font-medium'}>{quantityLabel}</p>
          <QuantitySelector
            label={quantityLabel}
            value={selectedQuantity}
            onChange={setQuantity}
            min={minimumQuantity}
          />
        </div>

        {/* Current unit price and subtotal */}
        <div className={cn('flex items-baseline justify-between gap-2', catalog ? styles.priceTotals : 'border-y py-3')}>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{isPair ? t('pricePerPair') : t('unitPrice')}</p>
            <p className="text-xl font-bold text-primary">{displayPrice(currentPrice)}</p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-sm text-muted-foreground">{t('subtotal')}</p>
            <p className="text-xl font-bold">{displayPrice(currentPrice, selectedQuantity)}</p>
          </div>
        </div>

        {/* Next tier hint */}
        {!catalog && tierHint && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 text-amber-800 rounded-lg text-sm">
            <Lightbulb className="h-5 w-5 shrink-0 mt-0.5" />
            {tierHint}
          </div>
        )}
        {summary}
      </div>

      {/* Add to quote button */}
      <div
        className={cn(
          hasPanelHeader && 'lg:sticky lg:bottom-0 lg:z-20 lg:shrink-0 lg:border-t lg:bg-background lg:pb-1 lg:pt-3 lg:shadow-[0_-14px_24px_-22px_rgba(15,23,42,0.7)]'
        )}
      >
        {preview ? (
          <Button type="button" disabled size="lg" className="w-full">
            <FileText className="h-4 w-4 mr-2" />{t('addToQuote')}</Button>
        ) : cart && selectedVariant ? (
          <AddToCartButton productId={productId} variantId={selectedVariant.id} productName={productName + ' - ' + selectedVariant.name}
            productPrice={currentPrice} productImage={productImage} quantity={selectedQuantity} size="lg" className={styles.orderButton}>
            {t('addToCart')} <ArrowRight aria-hidden="true" />
          </AddToCartButton>
        ) : (
          <AddToQuoteButton
            productId={productId}
            productName={selectedVariant ? `${productName} - ${selectedVariant.name}` : productName}
            productPrice={currentPrice}
            productImage={productImage}
            sku={selectedVariant?.sku ?? sku}
            variantId={selectedVariant?.id}
            quantity={selectedQuantity}
            tierLabel={getCurrentTierLabel()}
            size="lg"
            className={cn('w-full', catalog && [styles.orderButton, styles.quoteButton])}
          >
            {catalog ? <>{t('addToQuote')} <ArrowRight aria-hidden="true" /></> : t('addToQuote')}
          </AddToQuoteButton>
        )}
      </div>
      {catalog && pricingTable && (
        <details className={styles.tierPricing}>
          <summary>{t('bulkPricing')}</summary>
          {pricingTable}
          {tierHint}
        </details>
      )}
    </div>
  )
}
