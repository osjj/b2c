"use client"

import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { useCurrency } from "@/components/currency/CurrencyProvider"
import { getLanguageSwitchHref, type AlternatePaths } from "@/i18n/alternate-paths"
import { isAppLocale } from "@/i18n/routing"
import { getPathname, usePathname } from "@/i18n/navigation"
import { usePagePathsRef } from "./PageAlternatePaths"
import styles from "./home-new.module.css"

type Props = { alternatePaths?: AlternatePaths; mobile?: boolean }

export function LocaleCurrencySwitch({ alternatePaths, mobile = false }: Props) {
  const locale = useLocale()
  const t = useTranslations("Common")
  const { currency, setCurrency } = useCurrency()
  const pathname = usePathname()
  const router = useRouter()
  const registrationRef = usePagePathsRef()
  const [switching, startTransition] = useTransition()

  function changeLanguage(target: string) {
    if (!isAppLocale(target)) return
    const page = registrationRef?.current
    const paths = alternatePaths ?? (page?.pathname === pathname ? page.paths : undefined)
    const { search, hash } = window.location
    const section = hash && pathname.startsWith('/blog/')
      ? document.getElementById(hash.slice(1))?.querySelector('span[id^="blog-section:"]')
      : null
    const href = getLanguageSwitchHref(pathname, target, paths, search, section ? '#' + section.id : hash)
    // Navigate straight to the canonical URL so an /en redirect cannot drop the fragment.
    const destination = getPathname({ href, locale: target })
    startTransition(() => router.replace(destination))
  }

  return (
    <div className={mobile ? styles.mobilePreferences : styles.topbarPreferences}>
      <label>
        <span className={mobile ? undefined : "sr-only"}>{t("language")}</span>
        <select value={locale} disabled={switching} onChange={event => changeLanguage(event.target.value)}>
          <option value="en" lang="en">EN</option>
          <option value="fr" lang="fr">FR</option>
          <option value="es" lang="es">ES</option>
        </select>
      </label>
      <label>
        <span className={mobile ? undefined : "sr-only"}>{t("currency")}</span>
        <select value={currency} onChange={event => {
          const next = event.target.value
          if (next === "USD" || next === "EUR") setCurrency(next)
        }}>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
      </label>
    </div>
  )
}
