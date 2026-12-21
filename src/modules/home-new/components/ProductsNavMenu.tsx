"use client"

import { useTranslations } from 'next-intl'
import { Link, usePathname } from "@/i18n/navigation"
import {
  ArrowRight,
  Boxes,
  ChevronDown,
  ChevronRight,
  Ear,
  Eye,
  Flame,
  Footprints,
  Hand,
  HardHat,
  Package,
  ShieldCheck,
  Shirt,
  Umbrella,
  Wind,
  type LucideIcon,
} from "lucide-react"
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react"
import type { buildProductCategoryNavigation } from "@/lib/product-category-navigation"
import styles from "./products-nav-menu.module.css"

type ProductsNavMenuProps = {
  categories: ReturnType<typeof buildProductCategoryNavigation>
  active: boolean
  mobile?: boolean
  onNavigate?: () => void
}

const categoryIcons: Record<string, LucideIcon> = {
  "fall-protection": ShieldCheck,
  "respiratory-protection": Wind,
  "body-protection": Shirt,
  "hand-protection": Hand,
  "hearing-protection": Ear,
  "head-protection": HardHat,
  "firefighting-equipment": Flame,
  "eye-protection": Eye,
  rainwear: Umbrella,
  "foot-protection": Footprints,
  "other-supplies": Boxes,
}

export function ProductsNavMenu({
  categories,
  active,
  mobile = false,
  onNavigate,
}: ProductsNavMenuProps) {
  const t = useTranslations('Home')

  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstCategoryRef = useRef<HTMLAnchorElement>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const keyboardFocusRef = useRef(false)
  const skipFocusOpenRef = useRef(false)
  const focusFirstRef = useRef(false)
  const panelId = useId()
  const hasCategories = categories.length > 0
  const currentCategory = categories.find(({ href }) => href === pathname)
    ?? categories.find(({ href }) => pathname.startsWith(`${href}/`))

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const close = useCallback(() => {
    cancelClose()
    focusFirstRef.current = false
    setOpen(false)
  }, [cancelClose])

  const closeAndRestoreFocus = useCallback(() => {
    close()
    skipFocusOpenRef.current = true
    toggleRef.current?.focus()
    skipFocusOpenRef.current = false
  }, [close])

  useEffect(() => cancelClose, [cancelClose])

  useEffect(() => {
    if (!open) return
    if (focusFirstRef.current) {
      firstCategoryRef.current?.focus()
      focusFirstRef.current = false
    }

    // The mobile panel occupies space above the next links. Collapsing on
    // pointerdown or focus changes would move the target before its click.
    const outsideEvent = mobile ? "click" : "pointerdown"
    const outside = (event: Event) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) close()
    }
    const keydown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      event.preventDefault()
      closeAndRestoreFocus()
    }

    document.addEventListener(outsideEvent, outside)
    if (!mobile) document.addEventListener("focusin", outside)
    document.addEventListener("keydown", keydown)
    // Mobile browser chrome resizes the viewport while scrolling. Keep the
    // links still until the parent menu closes or switches to desktop.
    if (!mobile) window.addEventListener("resize", close)
    window.addEventListener("popstate", close)
    return () => {
      document.removeEventListener(outsideEvent, outside)
      if (!mobile) document.removeEventListener("focusin", outside)
      document.removeEventListener("keydown", keydown)
      if (!mobile) window.removeEventListener("resize", close)
      window.removeEventListener("popstate", close)
    }
  }, [open, mobile, close, closeAndRestoreFocus])

  const navigate = () => {
    close()
    onNavigate?.()
  }

  const keydown = (event: KeyboardEvent<HTMLDivElement>) => {
    keyboardFocusRef.current = true
    if (event.key === "Escape" && open) {
      event.preventDefault()
      event.stopPropagation()
      closeAndRestoreFocus()
    } else if (
      event.key === "ArrowDown" &&
      hasCategories &&
      event.target instanceof HTMLElement &&
      event.target.closest(`.${styles.trigger}`)
    ) {
      event.preventDefault()
      cancelClose()
      if (open) firstCategoryRef.current?.focus()
      else {
        focusFirstRef.current = true
        setOpen(true)
      }
    }
  }

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${mobile ? styles.mobile : styles.desktop}`}
      data-active={active}
      onKeyDown={keydown}
      onPointerDown={() => { keyboardFocusRef.current = false }}
      onPointerEnter={(event) => {
        cancelClose()
        if (!mobile && hasCategories && event.pointerType !== "touch") setOpen(true)
      }}
      onPointerLeave={() => {
        if (mobile) return
        cancelClose()
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null
          if (keyboardFocusRef.current && panelRef.current?.contains(document.activeElement)) return
          close()
        }, 150)
      }}
      onFocusCapture={(event) => {
        cancelClose()
        if (event.target.matches(":focus-visible")) {
          keyboardFocusRef.current = true
          if (!mobile && hasCategories && !skipFocusOpenRef.current) setOpen(true)
        }
      }}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          keyboardFocusRef.current = false
          if (!mobile) close()
        }
      }}
    >
      <div className={styles.trigger}>
        <Link
          className={styles.productsLink}
          href="/products"
          prefetch={false}
          aria-current={active ? "page" : undefined}
          onClick={navigate}
        >{t('products')}</Link>
        {hasCategories && (
          <button
            ref={toggleRef}
            className={styles.toggle}
            type="button"
            aria-label={t('browseProductCategories')}
            aria-controls={panelId}
            aria-expanded={open}
            onClick={() => {
              cancelClose()
              setOpen((value) => !value)
            }}
          >
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      {open && hasCategories && (
        <section ref={panelRef} className={styles.panel} id={panelId} aria-label={t('productCategories')}>
          <div className={styles.catalogIntro}>
            <p className={styles.catalogLabel}>{t('productCatalog')}</p>
            <p className={styles.catalogTitle}>{t('findYourProtection')}</p>
            <p className={styles.catalogDescription}>{t('browseOurRangeByCategory')}</p>
            <Link className={styles.allProducts} href="/products" prefetch={false} aria-current={pathname === "/products" ? "page" : undefined} onClick={navigate}>{t('allProducts')}{' '}<ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.catalogContent}>
            <p className={styles.panelLabel}>{t('shopByCategory')}</p>
            <ul className={styles.categories}>
              {categories.map((category, index) => {
                const Icon = categoryIcons[category.slug] ?? Package
                const current = category === currentCategory
                return (
                  <li key={category.id}>
                    <Link
                      ref={index === 0 ? firstCategoryRef : undefined}
                      className={styles.categoryLink}
                      href={category.href}
                      prefetch={false}
                      aria-current={current ? (category.href === pathname ? "page" : "location") : undefined}
                      onClick={navigate}
                    >
                      <span className={styles.categoryIcon}>
                        <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className={styles.categoryName}>{category.name}</span>
                      <ChevronRight className={styles.categoryArrow} size={13} aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}
