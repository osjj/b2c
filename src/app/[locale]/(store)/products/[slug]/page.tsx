import { isNonDefaultLocale } from '@/i18n/routing'
import { buildAlternatePaths } from '@/i18n/alternate-paths'
import { getPublishedLocalePaths } from '@/lib/published-fr-paths'
import { getCurrencySettings } from '@/lib/currency/settings'
import { getSchemaMoney } from '@/lib/currency/schema-money'
import { localizedOpenGraph } from '@/lib/seo-alternates'
import { useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cache, Suspense } from 'react'
import type { AppLocale } from '@/i18n/routing'
import { getLocaleParams } from '@/i18n/params'
import { permanentRedirect, Link } from '@/i18n/navigation'
import { getPageAlternates, getStorefrontBaseUrl } from '@/i18n/metadata'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import type { Metadata } from 'next'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { getProductBySlug } from '@/actions/products'
import { getCatalogProductCards } from '@/lib/store-catalog-data'
import { getTierPriceRange, type PriceTier } from '@/lib/pricing'
import { getQuoteMinimum, quotePriceBands } from '@/lib/quote-quantity'
import { PriceDisplay } from '@/components/currency/PriceDisplay'
import { AddToCartButton } from '@/components/store/add-to-cart-button'
import { B2BProductActions, type B2BProductVariant } from '@/components/store/b2b-product-actions'
import { ProductCard } from '@/components/store/product-card'
import { ProductImageGallery } from '@/components/store/product-image-gallery'
import { ContentRenderer } from '@/components/store/content-renderer'
import { ProductJsonLd, BreadcrumbJsonLd } from '@/components/seo'
import { ProductSectionTabs } from '@/components/store/product-section-tabs'
import styles from '@/components/store/product-detail.module.css'
import {
  buildProductMetaDescription,
  buildProductMetaTitle,
} from '@/lib/product-seo'
import { FRP_HELMET_INQUIRY_SOURCE, getFrpHelmetProcurementSpecs, WHITE_FRP_HELMET_SKU } from '@/lib/frp-helmet-procurement'
import { buildProductCategoryBreadcrumbs } from '@/lib/product-category-breadcrumbs'
import {
  getStorefrontVisibleProductSpecifications,
  type ProductSpecification,
  findProductSpecificationValue,
} from '@/lib/product-specification-visibility'

type ProductContent = Parameters<typeof ContentRenderer>[0]['content']

type ProcurementSummaryItem = {
  label: string
  value: string
}

type ProductVariantOptionValue = B2BProductVariant['options'][string]
type ProductVariantOptions = Record<string, ProductVariantOptionValue>

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

// Metadata and the visible page must agree on price and availability within
// one render. A later request still reads current stock and variant prices.
const readProduct = cache(getProductBySlug)
const readSettings = cache(getCurrencySettings)

function isProductVariantOptionValue(value: unknown): value is ProductVariantOptionValue {
  return (
    value === null
    || typeof value === 'string'
    || typeof value === 'number'
    || typeof value === 'boolean'
  )
}

function normalizeVariantOptions(value: unknown): ProductVariantOptions {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  return Object.entries(value).reduce<ProductVariantOptions>((options, [key, optionValue]) => {
    if (isProductVariantOptionValue(optionValue)) {
      options[key] = optionValue
    }
    return options
  }, {})
}

function ProductProcurementSummary({
  items,
}: {
  items: ProcurementSummaryItem[]
}) {
  const t = useTranslations('Catalog')
  if (items.length === 0) return null

  return (
    <div className={styles.summary}>
      <a href="#specifications" className={styles.summaryTitle}>{t('specifications')} <ArrowRight aria-hidden="true" />
      </a>
      <dl aria-label={t('procurementSummary')}>
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function SpecificationList({ specifications }: { specifications: ProductSpecification[] }) {
  return (
    <dl className={styles.specifications}>
      {specifications.map(({ name, value }, index) => (
        <div key={index}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

async function RelatedProducts({ categoryId, productId, locale }: {
  categoryId: string
  productId: string
  locale: AppLocale
}) {
  const [products, t] = await Promise.all([
    getCatalogProductCards({ categoryId, limit: 4 }, locale),
    getTranslations('Catalog'),
  ])
  const related = products.filter(product => product.id !== productId)
  if (!related.length) return null

  return (
    <section className={styles.contentSection}>
      <h2>{t('relatedProducts')}</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {related.map((product, index) => (
          <ProductCard key={product.id} product={product} index={index} variant="catalog" deferImage />
        ))}
      </div>
    </section>
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug: requestedSlug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const [t, product, settings] = await Promise.all([
    getTranslations('Catalog'), readProduct(requestedSlug, locale), readSettings(),
  ])

  if (!product) {
    return {
      title: t('productNotFound'),
      description: t('theRequestedProductCouldNotBeFound'),
    }
  }

  const alternates = getPageAlternates(`/products/${product.slug}`, locale, product.availableLocales)
  const offer = getSchemaMoney(product.price, locale, settings)
  const productImage = product.ogImage || product.images[0]?.url
  const productImageAlt = product.images[0]?.alt || product.name

  // Curated SEO fields win; generated fallbacks stop at clean phrase/sentence boundaries.
  const title = buildProductMetaTitle(product, locale)
  const description = buildProductMetaDescription({ ...product, description: product.description || t('productMetaFallback', { name: product.name }) })

  // Parse keywords from database or generate defaults
  const keywordsFromDb = product.metaKeywords
  const keywords = keywordsFromDb
    ? keywordsFromDb.split(',').map((k: string) => k.trim())
    : [product.name, product.category?.name, locale === 'fr' ? 'EPI' : locale === 'es' ? 'EPP' : 'PPE', t('safetyEquipment'), product.sku].filter(Boolean)

  // OG fields with fallbacks
  const ogTitle = product.ogTitle || title
  const ogDescription = product.ogDescription || description

  return {
    title: {
      absolute: title,
    },
    description,
    keywords: keywords as string[],
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: alternates.canonical,
      siteName: 'Laifappe',
      images: productImage
        ? [
            {
              url: productImage,
              width: 800,
              height: 800,
              alt: productImageAlt,
            },
          ]
        : [],
      type: 'website',
      ...localizedOpenGraph(locale, alternates.languages),
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: productImage ? [productImage] : [],
    },
    alternates,
    other: {
      'product:price:amount': String(offer.price),
      'product:price:currency': offer.priceCurrency,
    },
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const [t, product, settings] = await Promise.all([
    getTranslations('Catalog'), readProduct(slug, locale), readSettings(),
  ])

  if (!product) {
    notFound()
  }

  if (product.slug !== slug) {
    permanentRedirect({ href: `/products/${product.slug}`, locale })
  }

  const hasDiscount = product.comparePrice && Number(product.comparePrice) > Number(product.price)
  const discountPercentage = hasDiscount
    ? Math.round((1 - Number(product.price) / Number(product.comparePrice)) * 100)
    : 0
  const normalizedPriceTiers: PriceTier[] = product.priceTiers?.map((tier) => ({
    id: tier.id,
    minQuantity: tier.minQuantity,
    maxQuantity: tier.maxQuantity,
    price: Number(tier.price),
    sortOrder: tier.sortOrder,
  })) || []
  const normalizedVariants: B2BProductVariant[] = product.variants?.map((variant) => ({
    id: variant.id,
    name: variant.name,
    sku: variant.sku,
    price: Number(variant.price),
    stock: variant.stock,
    options: normalizeVariantOptions(variant.options),
    displayOptions: variant.displayOptions,
    optionLabels: variant.optionLabels,
  })) || []
  if (product.requiresVariantSelection && normalizedVariants.some(variant => !Object.values(variant.options).some(value => value != null && value !== ''))) {
    // Older variants may have only a SKU. Each purchasable row still needs its own stock and price.
    for (const variant of normalizedVariants) {
      variant.options = { SKU: variant.sku }
      variant.displayOptions = { SKU: variant.name + ' · ' + variant.sku }
    }
  }

  const baseUrl = getStorefrontBaseUrl(locale)
  const productPath = `/products/${product.slug}`

  const visibleSpecs = getStorefrontVisibleProductSpecifications(product.specifications)
  const isWhiteFrpHelmet = product.sku === WHITE_FRP_HELMET_SKU
  const isB2B = process.env.NEXT_PUBLIC_PROJECT_TYPE === 'B2B'
  const quoteMinimum = isB2B ? getQuoteMinimum(visibleSpecs) : null
  const orderPriceTiers = quotePriceBands(normalizedPriceTiers, quoteMinimum?.minimumQuantity ?? 1)
  const tierPriceRange = getTierPriceRange(orderPriceTiers)
  const productContent = product.content as unknown as ProductContent
  const publishedFrPaths = isNonDefaultLocale(locale) && productContent ? await getPublishedLocalePaths(locale) : undefined
  const minimumQuantity = normalizedPriceTiers.length > 0
    ? Math.min(...normalizedPriceTiers.map((tier) => tier.minQuantity)) : null
  const minimumOrderFromTier = minimumQuantity === null ? null : t('arg1Units', { arg1: minimumQuantity })
  const detailSpecs = isWhiteFrpHelmet ? [
    ...visibleSpecs,
    ...getFrpHelmetProcurementSpecs(isB2B ? minimumQuantity : null),
  ] : visibleSpecs
  const procurementSummaryItems = [
    { label: t('material'), value: findProductSpecificationValue(visibleSpecs, ['Upper material', 'Material']) },
    { label: t('toe'), value: findProductSpecificationValue(visibleSpecs, ['Toe protection', 'Toe cap']) },
    { label: t('mOQ'), value: findProductSpecificationValue(visibleSpecs, ['Minimum order']) || minimumOrderFromTier },
    { label: t('package'), value: findProductSpecificationValue(visibleSpecs, ['Package size']) },
    { label: t('grossWeight'), value: findProductSpecificationValue(visibleSpecs, ['Gross weight']) },
    { label: t('origin'), value: findProductSpecificationValue(visibleSpecs, ['Origin']) },
    { label: t('standard'), value: findProductSpecificationValue(visibleSpecs, ['Standard reference', 'Standard']) },
  ].filter((item): item is ProcurementSummaryItem => Boolean(item.value))

  const productAttributes = product.attributeValues
    .filter((attributeValue) => attributeValue.attribute.isActive)
    .sort((a, b) => a.attribute.sortOrder - b.attribute.sortOrder)
    .flatMap((attributeValue): ProductSpecification[] => {
      const selectedValues = attributeValue.optionIds
        .map((id) => attributeValue.attribute.options?.find((option) => option.id === id)?.value)
        .filter(Boolean)
        .join(', ')
      const booleanValue = attributeValue.boolValue === null
        ? ''
        : attributeValue.boolValue ? t('yes') : t('no')
      const value = attributeValue.textValue
        || attributeValue.option?.value
        || (attributeValue.optionIds.length ? selectedValues : booleanValue)
      return value ? [{ name: attributeValue.attribute.name, value }] : []
    })
  const hasSpecifications = detailSpecs.length > 0
    || productAttributes.length > 0
    || procurementSummaryItems.length > 0

  // Visible navigation and JSON-LD share public category destinations.
  const categoryBreadcrumbs = buildProductCategoryBreadcrumbs(product.category).filter(item => item.name)
  const breadcrumbItems = [
    { name: t('home'), url: baseUrl },
    { name: t('products'), url: `${baseUrl}/products` },
    ...categoryBreadcrumbs.map(({ name, href }) => ({ name, url: `${baseUrl}${href}` })),
    { name: product.name, url: `${baseUrl}${productPath}` },
  ]

  const purchaseSummary = <ProductProcurementSummary items={procurementSummaryItems.slice(0, 3)} />

  return (
    <>
      <PageAlternatePaths alternatePaths={buildAlternatePaths(productPath, product.availableLocales)} />
      <ProductJsonLd
        product={product}
        locale={locale}
        settings={settings}
        baseUrl={baseUrl}
        orderTiers={isWhiteFrpHelmet && isB2B ? normalizedPriceTiers : undefined}
      />
      <BreadcrumbJsonLd locale={locale} items={breadcrumbItems} />

      <div className={styles.page}>
        <div className={styles.shell}>
          <nav aria-label={t('breadcrumb')} className={styles.breadcrumb}>
            <Link href="/">{t('home')}</Link>
            <span className={styles.breadcrumbItem}>
              <ChevronRight aria-hidden="true" />
              <Link href="/products" prefetch={false}>{t('products')}</Link>
            </span>
            {categoryBreadcrumbs.map(({ name, href }) => (
              <span className={styles.breadcrumbItem} key={href}>
                <ChevronRight aria-hidden="true" />
                <Link href={href} prefetch={false}>{name}</Link>
              </span>
            ))}
            <span className={styles.breadcrumbItem}>
              <ChevronRight aria-hidden="true" />
              <span aria-current="page">{product.name}</span>
            </span>
          </nav>

          <div className={styles.hero}>
            <div className={styles.heading}>
              <h1>{product.name}</h1>
              <div className={styles.headlinePrice}>
                <span>
                  <PriceDisplay amountUsd={tierPriceRange?.min ?? String(product.price)} />
                  {tierPriceRange && tierPriceRange.min !== tierPriceRange.max && (
                    <> – <PriceDisplay amountUsd={tierPriceRange.max} /></>
                  )}
                  {quoteMinimum?.isPair && `/${t('pair')}`}
                </span>
                {hasDiscount && <s><PriceDisplay amountUsd={String(product.comparePrice)} /></s>}
                {product.sku && normalizedVariants.length === 0 && (
                  <span className={styles.sku}>{t('sKU')} {product.sku}</span>
                )}
              </div>
            </div>
            <div className={styles.media}>
              <ProductImageGallery
                images={product.images.map(({ id, url, alt }) => ({ id, url, alt }))}
                productName={product.name}
                hasDiscount={Boolean(hasDiscount)}
                discountPercentage={discountPercentage}
                catalog
              />
            </div>
            <div className={styles.purchase}>
              {product.requiresVariantSelection && !normalizedVariants.length ? (
                <div className={styles.orderPanel}>{purchaseSummary}<p>{t('variantsUnavailable')}</p></div>
              ) : isB2B || product.requiresVariantSelection ? (
                <B2BProductActions
                  productId={product.id}
                  productName={product.name}
                  productImage={product.images[0]?.url}
                  sku={product.sku || undefined}
                  defaultPrice={Number(product.price)}
                  priceTiers={orderPriceTiers}
                  quoteMinimum={quoteMinimum}
                  variants={normalizedVariants}
                  cart={!isB2B}
                  summary={purchaseSummary}
                  catalog
                />
              ) : (
                <div className={styles.orderPanel}>
                  {purchaseSummary}
                  <AddToCartButton
                    productId={product.id}
                    productName={product.name}
                    productPrice={Number(product.price)}
                    productImage={product.images[0]?.url}
                    size="lg"
                    className={styles.orderButton}
                  >{t('addToCart')} <ArrowRight aria-hidden="true" />
                  </AddToCartButton>
                </div>
              )}
            </div>
          </div>
        </div>

        <ProductSectionTabs
          hasDescription={Boolean(product.description)}
          hasSpecifications={hasSpecifications}
          hasDetails={Boolean(productContent)}
        />

        <div className={styles.shell}>
          {product.description && (
            <section id="description" className={styles.contentSection}>
              <h2>{t('description')}</h2>
              <p className="max-w-[75ch] whitespace-pre-line leading-relaxed">
                {product.description}
              </p>
            </section>
          )}

          {hasSpecifications && (
            <section id="specifications" className={styles.contentSection}>
              <h2>{t('specifications')}</h2>
              {detailSpecs.length > 0 ? (
                <SpecificationList specifications={detailSpecs} />
              ) : procurementSummaryItems.length > 0 && (
                <SpecificationList specifications={procurementSummaryItems.map(({ label, value }) => ({ name: label, value }))} />
              )}
              {productAttributes.length > 0 && (
                <div className={detailSpecs.length > 0 || procurementSummaryItems.length > 0 ? 'mt-6' : undefined}>
                  <h3 className="mb-2 text-sm font-semibold">{t('productAttributes')}</h3>
                  <SpecificationList specifications={productAttributes} />
                </div>
              )}
              {isWhiteFrpHelmet && (
                <Link
                  href={`/quote?source=${FRP_HELMET_INQUIRY_SOURCE}`}
                  data-source={FRP_HELMET_INQUIRY_SOURCE}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"
                >{t('requestPricingAndLeadTime')} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            </section>
          )}

          {productContent && (
            <section id="product-details" className={styles.contentSection}>
              <h2>{t('productDetails')}</h2>
              <ContentRenderer locale={locale} publishedFrPaths={publishedFrPaths} content={productContent} seamlessDetailImages />
            </section>
          )}

          {product.categoryId && (
            <Suspense fallback={null}>
              <RelatedProducts categoryId={product.categoryId} productId={product.id} locale={locale} />
            </Suspense>
          )}
        </div>
      </div>
    </>
  )
}
