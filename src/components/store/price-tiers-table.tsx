'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/utils'
import { getTierSavingsReference, type PriceTier } from '@/lib/pricing'

interface PriceTiersTableProps {
  tiers: PriceTier[]
  displayPrice?: (usd: number) => ReactNode
  currentQuantity: number
  isPair?: boolean
  defaultPrice: number
}

export function PriceTiersTable({ tiers, currentQuantity, defaultPrice, isPair, displayPrice = formatPrice }: PriceTiersTableProps) {
  const t = useTranslations('Catalog')
  if (!tiers || tiers.length === 0) {
    return null
  }

  const sortedTiers = [...tiers].sort((a, b) => a.minQuantity - b.minQuantity)
  const savingsReference = getTierSavingsReference(sortedTiers, defaultPrice)

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="grid grid-cols-3 text-sm font-medium bg-muted/50 px-4 py-2">
        <div>{t('quantity')}</div>
        <div>{t('unitPrice')}</div>
        <div className="text-right">{t('savings')}</div>
      </div>
      <div className="divide-y">
        {sortedTiers.map((tier, index) => {
          const isActive =
            currentQuantity >= tier.minQuantity &&
            (tier.maxQuantity === null || currentQuantity <= tier.maxQuantity)
          const savings = savingsReference > 0 ? Math.round((1 - tier.price / savingsReference) * 100) : 0
          const isLowest = index === sortedTiers.length - 1

          return (
            <div
              key={tier.id}
              className={cn(
                'grid grid-cols-3 px-4 py-3 text-sm transition-colors',
                isActive && 'bg-primary/5 font-medium'
              )}
            >
              <div>
                {tier.minQuantity}
                {tier.maxQuantity ? `-${tier.maxQuantity}` : '+'} {isPair ? t('pairs') : t('units')}</div>
              <div className={cn(isActive && 'text-primary')}>
                {displayPrice(tier.price)}<wbr />/{isPair ? t('pair') : t('unit')}
              </div>
              <div className="text-right flex items-center justify-end gap-2">
                {savings > 0 ? (
                  <span className="text-green-600">{savings}%</span>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
                {isLowest && (
                  <span className="max-w-full [overflow-wrap:anywhere] text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{t('recommended')}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
