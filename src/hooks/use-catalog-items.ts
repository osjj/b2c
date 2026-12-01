'use client'

import { useEffect, useState } from 'react'
import { useLocale } from 'next-intl'
import { getVisibleCommerceItems } from '@/actions/quotes'

type RequestItems = Parameters<typeof getVisibleCommerceItems>[0]
type Rows = Awaited<ReturnType<typeof getVisibleCommerceItems>>
const pending = new Map<string, Promise<Rows>>()

export function useCatalogItems(items: RequestItems, hydrated: boolean, source: 'cart' | 'quote') {
  const locale = useLocale()
  const key = hydrated && (items.length || source === 'cart') ? JSON.stringify(items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity }))) : ''
  const [resolved, setResolved] = useState<{ key: string; rows: Rows; locale: string }>()
  useEffect(() => {
    if (!key) return
    let current = true
    const id = source + locale + key
    let request = pending.get(id)
    if (!request) {
      const load = source === 'cart'
        ? fetch(`/api/cart?locale=${locale}`).then(async response => {
          if (!response.ok) throw new Error('Unable to read cart')
          const result = await response.json()
          return result.items as Rows
        })
        : getVisibleCommerceItems(JSON.parse(key), locale)
      request = load.finally(() => pending.delete(id))
      pending.set(id, request)
    }
    request.then(rows => {
      if (current) setResolved({ key, rows, locale })
    }).catch(() => {
      if (current) setResolved({ key, rows: [], locale })
    })
    return () => { current = false }
  }, [key, locale, source])

  const ready = !key || (resolved?.key === key && resolved.locale === locale)
  return { items: ready && key ? resolved?.rows ?? [] : [], ready: hydrated && ready }
}
