'use client'

import {
  createContext, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react'
import type { AppLocale } from '@/i18n/routing'
import { isAnalyticsExcludedLocation } from '@/lib/analytics-scope'
import {
  currencyPreferenceKey, getDefaultCurrency, isCurrency, type Currency, type CurrencySettings,
} from '@/lib/currency/config'

type CurrencyContextValue = {
  locale: AppLocale
  settings: CurrencySettings
  currency: Currency
  setCurrency: (currency: Currency) => void
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null)
const preferenceChanged = 'laifappe:currency-change'
let sessionPreference: Currency | null = null

function readPreference(): Currency | null {
  try {
    const entry = document.cookie.split(';').map(value => value.trim())
      .find(value => value.startsWith(currencyPreferenceKey + '='))
    const cookie = entry?.slice(currencyPreferenceKey.length + 1)
    if (isCurrency(cookie)) return cookie
  } catch { /* Cookies can be unavailable in restricted browser contexts. */ }

  try {
    const stored = localStorage.getItem(currencyPreferenceKey)
    if (isCurrency(stored)) return stored
  } catch { /* The selection still works when persistent storage is unavailable. */ }
  return sessionPreference
}

function setCurrency(currency: Currency) {
  if (!isCurrency(currency)) return
  sessionPreference = currency
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `${currencyPreferenceKey}=${currency}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
  } catch { /* Try the other store independently. */ }
  try {
    localStorage.setItem(currencyPreferenceKey, currency)
  } catch { /* The in-memory selection is available for the current session. */ }
  window.dispatchEvent(new Event(preferenceChanged))
}

function subscribe(notify: () => void) {
  window.addEventListener(preferenceChanged, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(preferenceChanged, notify)
    window.removeEventListener('storage', notify)
  }
}

export function CurrencyProvider({ locale, settings, children }: {
  locale: AppLocale
  settings: CurrencySettings
  children: ReactNode
}) {
  // Defer reading persisted browser currency until after hydration commits so nested
  // Suspense boundaries (such as PriceDisplay) never hydrate against a different currency.
  const [preference, setPreference] = useState<Currency | null>(null)
  const currency = preference ?? getDefaultCurrency(locale)
  useEffect(() => {
    let active = true
    const syncPreference = () => {
      if (active) setPreference(readPreference())
    }
    queueMicrotask(syncPreference)
    const unsubscribe = subscribe(syncPreference)
    return () => {
      active = false
      unsubscribe()
    }
  }, [])
  useEffect(() => {
    // Hydration first renders the SSR snapshot; publish the resolved browser preference.
    if (currency !== (readPreference() ?? getDefaultCurrency(locale))) return
    document.documentElement.dataset.pageCurrency = currency
    if (isAnalyticsExcludedLocation(window.location)) return
    const target = window as Window & { dataLayer?: Record<string, string>[] }
    target.dataLayer ??= []
    target.dataLayer.push({ page_locale: locale, page_currency: currency })
  }, [currency, locale])
  const context = useMemo(() => ({ locale, currency, setCurrency, settings }), [locale, currency, settings])
  return <CurrencyContext.Provider value={context}>{children}</CurrencyContext.Provider>
}

export function useCurrency() {
  const value = useContext(CurrencyContext)
  if (!value) throw new Error('useCurrency requires CurrencyProvider')
  return value
}
