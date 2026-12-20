import { localizedOpenGraph } from '@/lib/seo-alternates'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getPageAlternates } from '@/i18n/metadata'
import { getProductsPageLocales } from '@/lib/published-product-count'
import { buildProductsPagePath, PRODUCTS_PAGE_SIZE } from '@/lib/products-pagination'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { Link, permanentRedirect } from '@/i18n/navigation'
import Image from 'next/image'
import { Metadata } from 'next'
import { ArrowRight } from 'lucide-react'
import { getProducts } from '@/actions/products'
import { getCategories } from '@/actions/categories'
import { getNavigationCategories } from '@/modules/home-new/lib/navigation-data'
import { ProductCard } from '@/components/store/product-card'
import { CatalogListingLayout, CatalogProductResults, CatalogSortForm } from '@/components/store/catalog-listing'
import styles from '@/components/store/catalog-listing.module.css'
import { buildPageTitle } from '@/lib/seo-title'
import { buildProductCategoryNavigation } from '@/lib/product-category-navigation'
import { normalizeCategoryPage } from '@/lib/category-pagination'
import { getCatalogSort } from '@/lib/catalog-sort'

const spotlight = [
  { slug: 's3-black-cowhide-steel-toe-safety-shoes', label: 'Black Cowhide Steel Toe Safety Shoes' },
  { slug: 'heavy-duty-cowhide-leather-back-cotton-blend-work-gloves', label: 'Cowhide Work Gloves' },
  { slug: 'ce-en397-abs-safety-helmet-with-switchable-vents-slotted', label: 'Yellow Safety Helmet' },
  { slug: 'reflective-quick-dry-work-polo-optional-trousers', label: 'Reflective Quick-Dry Work Polo' },
]

type Props = {
  params: LocalePageProps['params']
  searchParams: Promise<{
    page?: string | string[]
    category?: string | string[]
    sort?: string | string[]
    search?: string | string[]
  }>
}

export async function generateMetadata({ params: routeParams, searchParams }: Props): Promise<Metadata> {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const t = await getTranslations('Catalog')
  const params = await searchParams
  const search = typeof params.search === 'string' ? params.search : ''
  const page = normalizeCategoryPage(params.page)

  let title = t('wholesalePPEProductsSafetyEquipment')
  let description = t('browsePPEProductsFromLaifappeForBulkSourcing')

  if (search) {
    title = t('searchResultsForArg1', { arg1: search })
    description = t('searchDescription', { search })
  }

  if (page > 1) {
    title += ` - Page ${page}`
  }

  const alternates = getPageAlternates(
    buildProductsPagePath(page),
    locale,
    await getProductsPageLocales(page),
  )

  return {
    title: {
      absolute: buildPageTitle(title, { locale }),
    },
    description,
    openGraph: {
      ...localizedOpenGraph(locale, alternates.languages),
      title,
      description,
      url: alternates.canonical,
      siteName: 'Laifappe',
      type: 'website',
    },
    robots: {
      index: !search, // Don't index search result pages
      follow: true,
    },
    alternates: search ? {} : alternates,
  }
}

export default async function ProductsPage({ params: routeParams, searchParams }: Props) {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const t = await getTranslations('Catalog')
  const params = await searchParams
  const page = normalizeCategoryPage(params.page)
  const category = typeof params.category === 'string' ? params.category : ''
  const search = typeof params.search === 'string' ? params.search : ''
  const sort = getCatalogSort(params.sort)
  const showOverview = !search && page === 1

  // SEO: any `?category=` link (legacy cuid or slug) is a 301 to the canonical
  // `/categories/{slug}` URL. For child categories we go straight to the nested
  // URL so there's only one hop instead of two.
  if (category) {
    const match = (await getCategories({}, locale)).find(row => row.id === category || row.slug === category)
    if (match) {
      const target =
        match.parent && match.parent.isActive
          ? `/categories/${match.parent.slug}/${match.slug}`
          : `/categories/${match.slug}`
      permanentRedirect({ href: target, locale })
    }
  }

  const [listing, categories, featured, availableLocales] = await Promise.all([
    getProducts({
      page,
      search: search || undefined,
      limit: PRODUCTS_PAGE_SIZE,
      activeOnly: true,
      orderBy: sort.orderBy,
      priceDirection: sort.priceDirection,
    }, locale),
    getNavigationCategories(locale),
    showOverview
      ? getProducts({ activeOnly: true, slugs: spotlight.map(item => item.slug), requireImage: true, limit: spotlight.length }, locale)
          .then(result => result.products)
      : [],
    getProductsPageLocales(page),
  ])
  const navigationCategories = buildProductCategoryNavigation(categories)
  const spotlightProducts = spotlight.flatMap(({ slug, label }) => {
    const product = featured.find((entry) => entry.slug === slug)
    if (!product) return []
    return [{
      label: locale === 'fr' ? product.name : label,
      product: { ...product, price: Number(product.price), comparePrice: product.comparePrice ? Number(product.comparePrice) : null },
    }]
  })
  const remainingProducts = listing.products.filter(
    (product) => !spotlightProducts.some((entry) => entry.product.id === product.id),
  )
  const featuredProducts = [
    ...spotlightProducts,
    ...remainingProducts.map((product) => ({ product, label: undefined })),
  ].slice(0, spotlight.length)

  return (
    <CatalogListingLayout categories={navigationCategories}>
      <PageAlternatePaths alternatePaths={{ en: '/products', fr: availableLocales.includes('fr') ? '/products' : null }} />
      {showOverview ? (
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <div className={styles.heroStripes} aria-hidden="true">
              <span /><span /><span />
            </div>
            <h1 className={styles.heroTitle}>{t('allProductsPrefix')} <span>{t('products')}</span></h1>
            <p className={styles.heroDescription}>{t('workSafetyEquipment')}<br />{t('forIndustrialBuyers')}</p>
            <a href="#catalog-products" className={styles.browseButton}>{t('browseProducts')} <ArrowRight size={19} aria-hidden="true" />
            </a>
          </div>
          <div className={styles.heroArt}>
            <Image
              src="/catalog/catalog-hero.webp"
              alt=""
              fill
              priority
              sizes="(min-width: 960px) 56vw, (min-width: 640px) 70vw, 100vw"
            />
          </div>
        </header>
      ) : (
        <h1 className={styles.categoryTitle}>{search ? t('searchResultsForArg1', { arg1: search }) : t('allProducts')}</h1>
      )}
      {showOverview && featuredProducts.length > 0 && (
        <section className={styles.featureSection} aria-labelledby="featured-products">
          <h2 className="sr-only" id="featured-products">{t('featuredProducts')}</h2>
          <div className={styles.featureStrip}>
            {featuredProducts.map(({ product, label }) => (
              <ProductCard key={product.id} product={product} variant="featured" featuredLabel={label} />
            ))}
          </div>
        </section>
      )}
      <CatalogProductResults
        {...listing}
        emptyText={search ? t('noProductsMatchYourSearch') : t('noProductsFound')}
        toolbar={<CatalogSortForm path="/products" sort={sort.value} search={search} />}
      />
      {search && listing.products.length === 0 && (
        <Link href="/products" className={styles.browseButton}>{t('viewAllProducts')} <ArrowRight size={19} aria-hidden="true" /></Link>
      )}
    </CatalogListingLayout>
  )
}
