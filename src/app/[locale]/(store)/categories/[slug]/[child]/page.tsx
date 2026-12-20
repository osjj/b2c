import { localizedOpenGraph } from '@/lib/seo-alternates'
import { getPublishedFrPaths } from '@/lib/published-fr-paths'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { AppLocale } from '@/i18n/routing'
import { getLocaleParams } from '@/i18n/params'
import { getPageAlternates, getStorefrontBaseUrl } from '@/i18n/metadata'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { permanentRedirect } from '@/i18n/navigation'
import { Metadata } from 'next'
import { cache } from 'react'
import { getCategoryBySlug as readCategoryBySlug, getCategorySubtreeIds } from '@/actions/categories'
import { getNavigationCategories } from '@/modules/home-new/lib/navigation-data'
import { getProducts } from '@/actions/products'
import { CatalogCategoryHeader, CatalogListingLayout, CatalogProductResults, CatalogSortForm } from '@/components/store/catalog-listing'
import { CategorySeoContent } from '@/components/store/category-seo-content'
import { CategoryJsonLd, BreadcrumbJsonLd, FaqJsonLd } from '@/components/seo'
import { buildProductCategoryNavigation } from '@/lib/product-category-navigation'
import { getCategorySeoContent } from '@/lib/category-seo-content'
import { resolveChildCategoryMetadata } from '@/lib/child-category-metadata'
import { buildCategoryPagePath, buildCategoryPageTitle, getCategoryPageTranslations, normalizeCategoryPage } from '@/lib/category-pagination'
import { getCatalogSort } from '@/lib/catalog-sort'

const getCategoryBySlug = cache(readCategoryBySlug)

type Props = {
  params: Promise<{ locale: string; slug: string; child: string }>
  searchParams: Promise<{ page?: string | string[]; sort?: string | string[] }>
}

type NestedCategoryContext = {
  category: NonNullable<Awaited<ReturnType<typeof getCategoryBySlug>>>
  matchesParentSlug: boolean
}

// Resolve the child category once, then validate whether the requested parent
// slug still matches the active taxonomy. This lets us 301 old nested paths to
// the new canonical URL after category moves.
async function resolveNestedCategory(
  parentSlug: string,
  childSlug: string, locale: AppLocale,
): Promise<NestedCategoryContext | null> {
  const child = await getCategoryBySlug(childSlug, locale)
  if (!child || !child.parent) return null
  if (!child.parent.isActive) return null

  return {
    category: child,
    matchesParentSlug: child.parent.slug === parentSlug,
  }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale, child: childSlug, slug: parentSlug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Catalog')
  const page = normalizeCategoryPage((await searchParams).page)
  const resolved = await resolveNestedCategory(parentSlug, childSlug, locale)

  if (!resolved) {
    return {
      title: t('categoryNotFound'),
      description: t('theRequestedCategoryCouldNotBeFound'),
    }
  }

  const { category } = resolved
  const parent = category.parent

  if (!parent) {
    return {
      title: t('categoryNotFound'),
      description: t('theRequestedCategoryCouldNotBeFound'),
    }
  }

  const translations = getCategoryPageTranslations(buildCategoryPagePath(category.slug, parent.slug), page, category)
  const alternates = getPageAlternates(buildCategoryPagePath(category.slug, parent.slug, page), locale, translations.availableLocales)
  const seoContent = getCategorySeoContent(category, parent, locale)

  const { metaTitle, metaDescription: description } = resolveChildCategoryMetadata(category, seoContent, locale)
  const title = buildCategoryPageTitle(metaTitle, page, locale)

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

export default async function NestedCategoryPage({ params, searchParams }: Props) {
  const { locale, child: childSlug, slug: parentSlug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Catalog')
  const { page: pageParam, sort: sortParam } = await searchParams
  const page = normalizeCategoryPage(pageParam)
  const sort = getCatalogSort(sortParam)

  const resolved = await resolveNestedCategory(parentSlug, childSlug, locale)

  if (!resolved) {
    notFound()
  }

  const { category, matchesParentSlug } = resolved
  const parent = category.parent

  if (!parent) {
    notFound()
  }

  if (!matchesParentSlug) {
    permanentRedirect({ href: buildCategoryPagePath(category.slug, parent.slug, page), locale })
  }

  const subtreeIds = await getCategorySubtreeIds(category.id, locale)
  const [{ products, pagination }, categories] = await Promise.all([
    getProducts({
      page,
      categoryIds: subtreeIds,
      limit: 12,
      activeOnly: true,
      orderBy: sort.orderBy,
      priceDirection: sort.priceDirection,
    }, locale),
    getNavigationCategories(locale),
  ])

  if (page > 1 && page > pagination.totalPages) {
    notFound()
  }

  const categoryPath = buildCategoryPagePath(category.slug, parent.slug)
  const publishedFrPaths = locale === 'fr' ? await getPublishedFrPaths() : undefined
  const navigationCategories = buildProductCategoryNavigation(categories)
  const activeNavigationHref =
    navigationCategories.find((entry) => entry.id === category.id)?.href ??
    navigationCategories.find((entry) => entry.id === parent.id)?.href ??
    categoryPath

  const baseUrl = getStorefrontBaseUrl(locale)
  const categoryUrl = `${baseUrl}${buildCategoryPagePath(category.slug, parent.slug, page)}`
  const isSafetyShoes = parent.slug === 'foot-protection' && category.slug === 'safety-shoes'
  const seoContent = getCategorySeoContent(category, parent, locale)
  const heroDescription = seoContent.heroDescription ?? category.description
  const relatedLinks = parent.children
    .filter((item) => item.id !== category.id)
    .map((item) => ({
      name: item.name,
      href: `/categories/${parent.slug}/${item.slug}`,
    }))
  const popularProductLinks = products.slice(0, 4).map((product) => ({
    name: product.name,
    href: `/products/${product.slug}`,
  }))

  const breadcrumbItems = [
    { name: t('home'), url: baseUrl },
    { name: t('categories'), url: `${baseUrl}/categories` },
    ...(parent.name ? [{ name: parent.name, url: `${baseUrl}/categories/${parent.slug}` }] : []),
    {
      name: category.name,
      url: `${baseUrl}/categories/${parent.slug}/${category.slug}`,
    },
  ]

  return (
    <>
      <PageAlternatePaths alternatePaths={getCategoryPageTranslations(categoryPath, page, category).alternatePaths} />
      <CategoryJsonLd locale={locale}
        category={category}
        products={products}
        baseUrl={baseUrl}
        url={categoryUrl}
      />
      <BreadcrumbJsonLd locale={locale} items={breadcrumbItems} />
      <FaqJsonLd locale={locale} items={seoContent.faqs} />

      <CatalogListingLayout categories={navigationCategories} activeHref={activeNavigationHref}>
        <CatalogCategoryHeader
          publishedFrPaths={publishedFrPaths}
          name={category.name}
          headingTitle={seoContent.headingTitle}
          description={heroDescription}
          topSummary={seoContent.topSummary}
          image={isSafetyShoes ? '/catalog/foot-protection-hero.webp' : category.image || parent.image}
          breadcrumbs={[
            { name: t('home'), href: '/' },
            { name: t('categories'), href: '/categories' },
            ...(parent.name ? [{ name: parent.name, href: `/categories/${parent.slug}` }] : []),
          ]}
          subcategories={[
            ...(parent.name ? [{ name: t('all'), href: buildCategoryPagePath(parent.slug) }] : []),
            ...parent.children.map(({ name, slug }) => ({ name, href: buildCategoryPagePath(slug, parent.slug) })),
            ...category.children.map(({ name, slug }) => ({ name, href: buildCategoryPagePath(slug, category.slug) })),
          ]}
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
            publishedFrPaths={publishedFrPaths}
            category={category}
            parent={parent}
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
