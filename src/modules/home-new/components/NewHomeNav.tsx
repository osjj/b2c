"use client"

import { useTranslations } from 'next-intl'
import type { CopyTranslator } from '@/i18n/messages'


import Image from "next/image"
import { Link, usePathname } from "@/i18n/navigation"
import type { AlternatePaths } from "@/i18n/alternate-paths"
import { MiniQuote } from "@/components/store/mini-quote"
import type { buildProductCategoryNavigation } from "@/lib/product-category-navigation"
import { salesEmail, salesPhone } from "@/lib/storefront-contacts"
import { Mail, Menu, MessageCircle, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { QuoteDrawer } from "./QuoteRequestForm"
import styles from "./home-new.module.css"
import { pointerPressHandlers } from "./pointerPress"
import { ScrollProgress } from "./ScrollProgress"
import { ProductsNavMenu } from "./ProductsNavMenu"
import { LocaleCurrencySwitch } from "./LocaleCurrencySwitch"
import { ContactLinks } from "./ContactMenu"

const brandNameZh = "粤来发劳保"

function canWarmBlog() {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
  }).connection
  return !connection?.saveData && !connection?.effectiveType?.includes("2g")
}

const getNavLinks = (t: CopyTranslator<'Home'>) => ([
  { href: "/", label: t('home') },
  { href: "/products", label: t('products') },
  { href: "/wholesale-ppe", label: t('wholesale') },
  { href: "/cases", label: t('procurementCases') },
  { href: "/tools", label: t('tools') },
  { href: "/blog", label: t('blog') },
  { href: "/about", label: t('about') },
])

type NewHomeNavProps = {
  categories: ReturnType<typeof buildProductCategoryNavigation>
  alternatePaths?: AlternatePaths
}

export function NewHomeTopBar({ alternatePaths }: { alternatePaths?: AlternatePaths }) {
  const t = useTranslations('Home')

  return (
    <div className={styles.topbar}>
      <div className={styles.wrap}>
        <div className={styles.live}>
          <span className={styles.liveDot} />
          <span>{t('22YearsPpeManufacturingOemOdmQuoteIn24Hours')}</span>
        </div>
        <div className={styles.topLinks}>
          <a href={`mailto:${salesEmail}`}>{salesEmail}</a>
          <a href={salesPhone.tel}>{salesPhone.label}</a>
          <LocaleCurrencySwitch alternatePaths={alternatePaths} />
        </div>
      </div>
    </div>
  )
}

export function NewHomeNav(props: NewHomeNavProps) {
  const pathname = usePathname()
  return (
    <>
      <NewHomeTopBar alternatePaths={props.alternatePaths} />
      <NewHomeNavContent key={pathname} {...props} pathname={pathname} />
    </>
  )
}

function NewHomeNavContent({ categories, alternatePaths, pathname }: NewHomeNavProps & { pathname: string }) {
  const t = useTranslations('Home')

  const [menuOpen, setMenuOpen] = useState(false)
  const [warmBlog, setWarmBlog] = useState(false)
  const blogHover = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const cancelHover = () => clearTimeout(blogHover.current)
  const prepareBlog = () => {
    if (pathname !== "/blog" && canWarmBlog()) setWarmBlog(true)
  }
  // A quick click should start only the navigation request, not a second
  // full prefetch racing the click while the shared layout is still loading.
  const scheduleBlog = () => {
    cancelHover()
    if (!warmBlog) blogHover.current = setTimeout(prepareBlog, 120)
  }
  useEffect(() => cancelHover, [])
  const blogIntent = {
    onMouseEnter: scheduleBlog,
    onMouseLeave: cancelHover,
    onFocus: scheduleBlog,
    onBlur: cancelHover,
    onClick: cancelHover,
    prefetch: warmBlog,
  }
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const showQuoteList = process.env.NEXT_PUBLIC_PROJECT_TYPE === "B2B"

  useEffect(() => {
    if (!menuOpen) return
    const desktop = window.matchMedia("(min-width: 1024px)")
    const closeForDesktop = () => {
      if (desktop.matches) setMenuOpen(false)
    }
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      event.preventDefault()
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    const outside = (event: globalThis.PointerEvent | FocusEvent) => {
      if (!(event.target instanceof Node) || headerRef.current?.contains(event.target)) return
      setMenuOpen(false)
      if (event.type === "pointerdown" && menuRef.current?.contains(document.activeElement)) {
        menuButtonRef.current?.focus()
      }
    }
    closeForDesktop()
    desktop.addEventListener("change", closeForDesktop)
    document.addEventListener("keydown", keydown)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    const closeForNavigation = () => setMenuOpen(false)
    window.addEventListener("popstate", closeForNavigation)
    return () => {
      desktop.removeEventListener("change", closeForDesktop)
      document.removeEventListener("keydown", keydown)
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
      window.removeEventListener("popstate", closeForNavigation)
    }
  }, [menuOpen])

  const isActiveLink = (href: string) => {
    if (href === "/") {
      return pathname === "/"
    }

    if (href === "/blog" && (pathname === "/solutions" || pathname.startsWith("/solutions/"))) {
      return true
    }

    if (href === "/products" && (pathname === "/categories" || pathname.startsWith("/categories/"))) {
      return true
    }

    if (href === "/wholesale-ppe" && (pathname === "/oem-custom-ppe" || pathname === "/quality-certifications")) {
      return true
    }

    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <div className={styles.navSticky}>
      <header
        ref={headerRef}
        className={styles.nav}
        data-archivo-typography="true"
        data-industrial-page="true"
      >
        <div className={styles.wrap}>
          <Link className={styles.logo} href="/" aria-label={t('laifappeHomepage')}>
            <Image
              src="/favicon.ico"
              alt=""
              width={52}
              height={52}
              className={styles.logoIcon}
              priority
            />
            <span className={styles.logoText}>
              <strong>LAIFAPPE</strong>
              <small>
                <span lang="zh-CN">{brandNameZh}</span>
                {t('est2003')}
              </small>
            </span>
          </Link>
          <nav className={styles.navLinks} aria-label={t('storefrontNavigation')}>
            {getNavLinks(t).map((link) => {
              const isActive = isActiveLink(link.href)

              if (link.href === "/products") {
                return <ProductsNavMenu key={link.href} categories={categories} active={isActive} />
              }

              return (
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={isActive ? styles.navLinkActive : undefined}
                  href={link.href}
                  key={link.href}
                  {...(link.href === "/blog" ? blogIntent : {})}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
          <div className={styles.navRight}>
            <a
              aria-label={t('email')}
              className={`${styles.navBtn} ${styles.btnEmailNav}`}
              href={`mailto:${salesEmail}`}
              title={t('email')}
            >
              <span className={styles.mailIcon} aria-hidden="true">
                <Mail size={15} strokeWidth={2.2} />
              </span>
              <span className={styles.navBtnText}>{t('email')}</span>
            </a>
            <a
              aria-label={t('whatsapp')}
              className={`${styles.navBtn} ${styles.btnWa}`}
              href={salesPhone.whatsapp}
              title={t('whatsapp')}
            >
              <span className={styles.chatIcon} aria-hidden="true">
                <MessageCircle size={15} strokeWidth={2.3} />
              </span>
              <span className={styles.navBtnText}>{t('whatsapp')}</span>
            </a>
            <QuoteDrawer
              source="Header Request Quote"
              trigger={
                <button
                  {...pointerPressHandlers}
                  aria-label={t('requestQuote')}
                  className={`${styles.navBtn} ${styles.btnAccentNav}`}
                  title={t('requestQuote')}
                  type="button"
                >
                  <span className={styles.navBtnText}>{t('requestQuote')}</span>
                  <span className={styles.arr} aria-hidden="true">
                    &rarr;
                  </span>
                </button>
              }
            />
            <button
              {...pointerPressHandlers}
              ref={menuButtonRef}
              aria-controls="new-home-mobile-menu"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? t('closeNavigationMenu') : t('openNavigationMenu')}
              className={styles.mobileMenuButton}
              onClick={() => {
                if (!menuOpen) {
                  if (menuRef.current) menuRef.current.scrollTop = 0
                  prepareBlog()
                }
                setMenuOpen((open) => !open)
              }}
              type="button"
            >
              {menuOpen ? <X size={18} strokeWidth={2.2} /> : <Menu size={18} strokeWidth={2.2} />}
            </button>
            {showQuoteList && (
              <MiniQuote
                hideWhenEmpty
                triggerClassName={`${styles.navBtn} ${styles.btnQuoteNav}`}
                triggerLabel={t('quoteList')}
                triggerLabelClassName={styles.navBtnText}
              />
            )}
          </div>
        </div>
        <div
          ref={menuRef}
          className={`${styles.mobileMenu} ${menuOpen ? styles.mobileMenuOpen : ""}`}
          id="new-home-mobile-menu"
          inert={!menuOpen}
          aria-hidden={!menuOpen}
        >
          <nav aria-label={t('mobileStorefrontNavigation')}>
            {getNavLinks(t).map((link) => link.href === "/products" ? (
              <ProductsNavMenu
                key={`${link.href}-${menuOpen}`}
                categories={categories}
                active={isActiveLink(link.href)}
                mobile
                onNavigate={() => setMenuOpen(false)}
              />
            ) : (
              <Link
                aria-current={isActiveLink(link.href) ? "page" : undefined}
                href={link.href}
                key={link.href}
                prefetch={!menuOpen ? false : link.href === "/blog" ? warmBlog : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <LocaleCurrencySwitch alternatePaths={alternatePaths} mobile />
          <div className={styles.toolsMobileContacts}>
            <ContactLinks />
          </div>
        </div>
      </header>
      <ScrollProgress />
    </div>
  )
}
