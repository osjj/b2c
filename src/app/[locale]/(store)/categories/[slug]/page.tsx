import { localizedOpenGraph } from '@/lib/seo-alternates'
import { isNonDefaultLocale } from '@/i18n/routing'
import { getPublishedLocalePaths } from '@/lib/published-fr-paths'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getLocaleParams } from '@/i18n/params'
import { getPageAlternates, getStorefrontBaseUrl } from '@/i18n/metadata'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { permanentRedirect } from '@/i18n/navigation'
import { Metadata } from 'next'
import { getCatalogCategoryBySlug as getCategoryBySlug, getCatalogListing } from '@/lib/store-catalog-data'
import { getNavigationCategories } from '@/modules/home-new/lib/navigation-data'
import { CatalogCategoryHeader, CatalogListingLayout, CatalogProductResults, CatalogSortForm } from '@/components/store/catalog-listing'
import { CategorySeoContent } from '@/components/store/category-seo-content'
import { CategoryJsonLd, BreadcrumbJsonLd, FaqJsonLd } from '@/components/seo'
import { buildProductCategoryNavigation } from '@/lib/product-category-navigation'
import { getCategorySeoContent } from '@/lib/category-seo-content'
import { buildCategoryPagePath, buildCategoryPageTitle, getCategoryPageTranslations, normalizeCategoryPage } from '@/lib/category-pagination'
import { getCatalogSort } from '@/lib/catalog-sort'
import { categoryRedirectPath } from '../category-redirect'

type Props = {
  params: Promise<{ locale: string; slug: string }>
  searchParams: Promise<{ page?: string | string[]; sort?: string | string[] }>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, slug: requestedSlug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Catalog')
  const page = normalizeCategoryPage((await searchParams).page)
  const slug = requestedSlug === 'uncategorized' ? 'other-supplies' : requestedSlug
  const category = await getCategoryBySlug(slug, locale)

  if (!category) {
    return {
      title: t('categoryNotFound'),
      description: t('theRequestedCategoryCouldNotBeFound'),
    }
  }

  const translations = getCategoryPageTranslations(buildCategoryPagePath(category.slug, category.parent?.slug), page, category)
  const alternates = getPageAlternates(buildCategoryPagePath(category.slug, category.parent?.slug, page), locale, translations.availableLocales)
  const seoContent = getCategorySeoContent(category, category.parent, locale)

  // Use SEO fields from database if available, otherwise fallback to defaults
  const title = buildCategoryPageTitle(category.metaTitle || seoContent.metaTitle, page, locale)
  const description =
    category.metaDescription ||
    seoContent.metaDescription

  return {
    title: {
      absolute: title,
    },
    description,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
      siteName: 'Laifappe',
      images: category.image
        ? [
            {
              url: category.image,
              width: 800,
              height: 600,
              alt: category.name,
            },
          ]
        : [],
      type: 'website',
      ...localizedOpenGraph(locale, alternates.languages),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: category.image ? [category.image] : [],
    },
    alternates,
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Catalog')
  const { page: pageParam, sort: sortParam } = await searchParams
  const page = normalizeCategoryPage(pageParam)
  const sort = getCatalogSort(sortParam)

  if (slug === 'uncategorized') {
    if (isNonDefaultLocale(locale) && !await getCategoryBySlug('other-supplies', locale)) notFound()
    permanentRedirect({ href: categoryRedirectPath('other-supplies', null, page, sortParam), locale })
  }

  const category = await getCategoryBySlug(slug, locale)

  if (!category) {
    notFound()
  }

  // A child category always canonicalizes to /categories/{parent}/{slug} to keep
  // the hierarchy signal in the URL. Preserve any external link equity via 301.
  if (category.parent) {
    permanentRedirect({ href: categoryRedirectPath(category.slug, category.parent.slug, page, sortParam), locale })
  }

  // Roll up the whole subtree so the parent page keeps its listing after products
  // are moved into more-specific child categories.
  const [{ products, pagination }, categories, publishedPaths] = await Promise.all([
    getCatalogListing({
      locale, page, sort: sort.value,
      scope: { categoryIds: category.subtreeIds, includeUncategorized: category.slug === 'other-supplies' },
    }),
    getNavigationCategories(locale),
    isNonDefaultLocale(locale) ? getPublishedLocalePaths(locale) : undefined,
  ])

  if (page > 1 && page > pagination.totalPages) {
    notFound()
  }

  const navigationCategories = buildProductCategoryNavigation(categories)

  const baseUrl = getStorefrontBaseUrl(locale)
  const categoryUrl = `${baseUrl}${buildCategoryPagePath(category.slug, null, page)}`
  const categoryPath = buildCategoryPagePath(category.slug)
  const isFootProtection = category.slug === 'foot-protection'
  const seoContent = getCategorySeoContent(category, category.parent, locale)
  const relatedLinks = category.children.map((child) => ({
    name: child.name,
    href: `/categories/${category.slug}/${child.slug}`,
  }))
  const popularProductLinks = products.slice(0, 4).map((product) => ({
    name: product.name,
    href: `/products/${product.slug}`,
  }))

  // Breadcrumb items for JSON-LD
  const breadcrumbItems = [
    { name: t('home'), url: baseUrl },
    { name: t('categories'), url: `${baseUrl}/categories` },
    { name: category.name, url: `${baseUrl}/categories/${category.slug}` },
  ]

  return (
    <>
      <PageAlternatePaths alternatePaths={getCategoryPageTranslations(categoryPath, page, category).alternatePaths} />
      {/* SEO: Structured Data */}
      <CategoryJsonLd locale={locale} category={category} products={products} baseUrl={baseUrl} url={categoryUrl} />
      <BreadcrumbJsonLd locale={locale} items={breadcrumbItems} />
      <FaqJsonLd locale={locale} items={seoContent.faqs} />

      <CatalogListingLayout categories={navigationCategories} activeHref={categoryPath}>
        <CatalogCategoryHeader
          publishedFrPaths={publishedPaths}
          name={category.name}
          headingTitle={seoContent.headingTitle}
          description={seoContent.heroDescription ?? (isFootProtection ? t('safetyFootwearForConstructionIndustrialWorkAndOn') : category.description)}
          topSummary={seoContent.topSummary}
          image={isFootProtection ? '/catalog/foot-protection-hero.webp' : category.image}
          breadcrumbs={[{ name: t('home'), href: '/' }, { name: t('categories'), href: '/categories' }]}
          subcategories={relatedLinks.length ? [{ name: t('all'), href: categoryPath }, ...relatedLinks] : []}
          activeHref={categoryPath}
        />
        <CatalogProductResults
          products={products}
          pagination={pagination}
          variant="category"
          toolbar={<CatalogSortForm path={categoryPath} sort={sort.value} />}
        />
        <div className="mt-12">
          <CategorySeoContent
            publishedFrPaths={publishedPaths}
            category={category}
            productCount={pagination.total}
            childCount={category.children.length}
            relatedLinks={relatedLinks}
            popularProductLinks={popularProductLinks}
            productNames={products.map((product) => product.name)}
          />
        </div>
      </CatalogListingLayout>
    </>
  )
}
