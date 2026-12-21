import { canShowStorefrontLink } from '@/i18n/published-links'
import Image from 'next/image'
import Form from 'next/form'
import { useLocale, useTranslations } from 'next-intl'
import { getPathname, Link } from '@/i18n/navigation'
import { Suspense, type ReactNode } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import type { getCatalogListing } from '@/lib/store-catalog-data'
import { catalogSortOptions, type CatalogSortValue } from '@/lib/catalog-sort'
import type { CategorySeoContent as CategorySeoContentData } from '@/lib/category-seo-content'
import type { buildProductCategoryNavigation } from '@/lib/product-category-navigation'
import { ProductCard } from './product-card'
import { ProductCategoryNavigation } from './product-category-navigation'
import { StorePagination } from './store-pagination'
import styles from './catalog-listing.module.css'

type ListingData = Awaited<ReturnType<typeof getCatalogListing>>
type CatalogLink = { name: string; href: string }

export function CatalogListingLayout({
  categories,
  activeHref,
  children,
}: {
  categories: ReturnType<typeof buildProductCategoryNavigation>
  activeHref?: string
  children: ReactNode
}) {
  return (
    <div className={styles.layout}>
      <ProductCategoryNavigation categories={categories} activeHref={activeHref} />
      <div className={styles.content}>{children}</div>
    </div>
  )
}

export function CatalogCategoryHeader({
  name,
  headingTitle,
  publishedFrPaths,
  description,
  topSummary,
  image,
  breadcrumbs,
  subcategories,
  activeHref,
}: {
  name: string
  publishedFrPaths?: ReadonlySet<string>
  headingTitle?: string
  description?: string | null
  topSummary?: CategorySeoContentData['topSummary']
  image?: string | null
  breadcrumbs: CatalogLink[]
  subcategories: CatalogLink[]
  activeHref?: string
}) {
  const t = useTranslations('Catalog')
  return (
    <header className={styles.categoryHeader}>
      <nav className={styles.breadcrumbs} aria-label={t('breadcrumb')}>
        {breadcrumbs.map(({ name, href }) => (
          <span key={href}>
            <Link href={href}>{name}</Link>
            <ChevronRight size={13} aria-hidden="true" />
          </span>
        ))}
        <span aria-current="page">{name}</span>
      </nav>
      <div className={styles.categoryHero} data-has-image={Boolean(image)}>
        <div className={styles.categoryHeading}>
          <h1 className={styles.categoryTitle}>{headingTitle || name}</h1>
          {description && <p className={styles.categoryDescription}>{description}</p>}
        </div>
        {image && (
          <div className={styles.categoryHeroArt}>
            <Image
              src={image}
              alt=""
              fill
              sizes="(min-width: 1440px) 735px, (min-width: 960px) 51vw, (min-width: 768px) 66vw, 100vw"
              preload
            />
          </div>
        )}
      </div>
      {topSummary && (
        <section className={styles.categoryB2bSummary} aria-label={t('arg1B2BProcurementSummary', { arg1: name })}>
          <div className={styles.categoryB2bCopy}>
            <p className={styles.categoryB2bEyebrow}>{topSummary.eyebrow}</p>
            <p className={styles.categoryB2bBody}>{topSummary.body}</p>
            {topSummary.badges.length > 0 && (
              <ul className={styles.categoryB2bBadges}>
                {topSummary.badges.map((badge) => (
                  <li key={badge}>{badge}</li>
                ))}
              </ul>
            )}
          </div>
          {(!publishedFrPaths || canShowStorefrontLink(topSummary.ctaHref, publishedFrPaths)) && <div className={styles.categoryB2bAction}>
            <Link href={topSummary.ctaHref} className={styles.browseButton}>
              {topSummary.ctaLabel}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>}
        </section>
      )}
      {subcategories.length > 0 && (
        <nav aria-label={t('browseByType')} className={styles.subcategories}>
          <ul>
            {subcategories.map(({ href, name }) => (
              <li key={href}>
                <Link href={href} prefetch={false} aria-current={href === activeHref ? 'page' : undefined}>
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}

export function CatalogProductResults({
  products,
  pagination,
  toolbar,
  emptyText,
  variant = 'catalog',
}: ListingData & {
  toolbar?: ReactNode
  emptyText?: string
  variant?: 'catalog' | 'category'
}) {
  const t = useTranslations('Catalog')
  return (
    <section className={styles.results} id="catalog-products" aria-labelledby="catalog-results-heading">
      <h2 className="sr-only" id="catalog-results-heading">{t('productResults')}</h2>
      <div className={styles.toolbar}>
        <p>{t.rich('resultCount', { count: products.length, total: pagination.total, strong: text => <strong>{text}</strong> })}</p>
        {toolbar}
      </div>
      {products.length > 0 ? (
        <div className={styles.productGrid}>
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              variant={variant}
              deferImage={index >= 4}
            />
          ))}
        </div>
      ) : (
        <p className={styles.empty}>{emptyText ?? t('emptyCategory')}</p>
      )}
      {pagination.totalPages > 1 && (
        <div className={styles.pagination}>
          <Suspense fallback={null}>
            <StorePagination
              resultsId="catalog-products"
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
            />
          </Suspense>
        </div>
      )}
    </section>
  )
}

export function CatalogSortForm({
  path,
  sort,
  search,
}: {
  path: string
  sort: CatalogSortValue
  search?: string
}) {
  const t = useTranslations('Catalog')
  const locale = useLocale()
  return (
    <Form className={styles.sortForm} action={`${getPathname({ href: path, locale })}#catalog-products`} prefetch={false}>
      {search && <input type="hidden" name="search" value={search} />}
      <label htmlFor="catalog-sort">{t('sortBy')}</label>
      <select key={sort} id="catalog-sort" name="sort" defaultValue={sort}>
        {catalogSortOptions.map(({ value }) => <option key={value} value={value}>{t(`sortOptions.${value}`)}</option>)}
      </select>
      <button type="submit">{t('apply')}</button>
    </Form>
  )
}
