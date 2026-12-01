'use client'

import { useLocale } from 'next-intl'
import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useCartStore } from '@/stores/cart'

export function CartProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale()
  const { data: session } = useSession()
  const setCart = useCartStore((state) => state.setCart)

  // Sync cart from server when user logs in
  useEffect(() => {
    if (session?.user) {
      fetch(`/api/cart?locale=${locale}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.items) {
            setCart(data.items)
          }
        })
        .catch(console.error)
    }
  }, [session?.user, locale, setCart])

  return <>{children}</>
}
