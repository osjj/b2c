import { localizedOpenGraph } from '@/lib/seo-alternates'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getBlogPageLocales } from '@/lib/published-blog-count'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { getPageAlternates } from '@/i18n/metadata'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { notFound } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { getPublishedBlogPosts } from '@/actions/blog'
import { BlogIndustrySolutions } from '@/components/store/blog/blog-industry-solutions'
import { getPublishedSolutionCards } from '@/actions/solutions'
import { BlogPostCard } from '@/components/store/blog/blog-post-card'
import { StorePagination } from '@/components/store/store-pagination'
import {
  getStoreBlogPageConfig,
  getStoreBlogPageRange,
  getStoreBlogTotalPages,
  normalizeBlogPage,
  splitFeaturedBlogPost,
} from '@/lib/store-blog-pagination'
import { formatDate } from '@/lib/utils'
import styles from '@/components/store/blog/blog-layout.module.css'

type BlogIndexPageProps = {
  params: LocalePageProps['params']
  searchParams: Promise<{ page?: string | string[] }>
}

export const revalidate = 3600

export async function generateMetadata({ params: routeParams, searchParams }: BlogIndexPageProps): Promise<Metadata> {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const params = await searchParams
  const page = normalizeBlogPage(params.page)
  const title = page > 1 ? t('arg1PageArg2', { arg1: t('blogMetaTitle'), arg2: page }) : t('blogMetaTitle')
  const alternates = getPageAlternates(`/blog${page > 1 ? `?page=${page}` : ''}`, locale, await getBlogPageLocales(page))

  return {
    title,
    description: t('blogMetaDescription'),
    alternates,
    openGraph: {
      ...localizedOpenGraph(locale, alternates.languages),
      title,
      description: t('blogMetaDescription'),
      url: alternates.canonical,
      type: 'website',
    },
  }
}

export default async function BlogIndexPage({ params: routeParams, searchParams }: BlogIndexPageProps) {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const params = await searchParams
  const page = normalizeBlogPage(params.page)
  const pageConfig = getStoreBlogPageConfig(page)
  const [{ posts, total }, solutions, availableLocales] = await Promise.all([
    getPublishedBlogPosts({
      skip: pageConfig.skip,
      take: pageConfig.take,
    }, locale),
    getPublishedSolutionCards(locale),
    getBlogPageLocales(page),
  ])
  const totalPages = getStoreBlogTotalPages(total)

  if (page > 1 && page > totalPages) {
    notFound()
  }

  const { featuredPost: featured, regularPosts: rest } = splitFeaturedBlogPost(posts, page)
  const visibleRange = getStoreBlogPageRange(page, posts.length, total)

  return (
    <div className={styles.page}>
      <PageAlternatePaths alternatePaths={{ en: '/blog', fr: availableLocales.includes('fr') ? '/blog' : null }} />
      <div className={styles.frame}>
        <nav aria-label={t('breadcrumb')} className={styles.breadcrumb}>
          <ol>
            <li><Link href="/">{t('home')}</Link></li>
            <li aria-current="page">{t('blog')}</li>
          </ol>
        </nav>

        <header className={styles.indexMasthead}>
          <div>
            <h1 className={styles.indexTitle}>{t('pPEGuidesIndustrySolutions')}</h1>
            <p className={styles.indexIntro}>{t('findIndustryPPEPlansProductSelectionGuidesAnd')}</p>
          </div>
          <div className={styles.indexActions}>
            <nav aria-label={t('browseGuidesByContentType')} className={styles.jumpLinks}>
              {solutions.length > 0 ? (
                <Link href="#industry-solutions" className={styles.solidButton}>{t('industrySolutions')}</Link>
              ) : null}
              <Link href="#articles" className={solutions.length > 0 ? styles.outlineButton : styles.solidButton}>{t('articlesChecklists')}</Link>
            </nav>
            <p className={styles.sectionMeta}>
              {total} article{total === 1 ? '' : 's'}
            </p>
          </div>
        </header>

        <BlogIndustrySolutions solutions={solutions} />

        <div id="articles" className={styles.articleArchive}>
          {total === 0 ? (
            <p className={styles.empty}>{t('noArticlesPublishedYet')}</p>
          ) : (
            <>
              {featured ? (
                <section aria-label={t('featuredGuide')} className={styles.featuredSection}>
                  <Link href={`/blog/${featured.slug}`} className={styles.featuredCard}>
                    <div className={styles.featuredMedia}>
                      {featured.coverImage ? (
                        <Image
                          src={featured.coverImage}
                          alt={featured.title}
                          fill
                          sizes="(max-width: 719px) 100vw, 48vw"
                          className={styles.coverImage}
                          priority
                        />
                      ) : (
                        <span className={styles.imageFallback}>{t('noCoverImage')}</span>
                      )}
                    </div>
                    <div className={styles.featuredCopy}>
                      <p className={styles.eyebrow}>{t('featuredGuide')}</p>
                      <time dateTime={(featured.publishedAt ?? featured.createdAt).toISOString()} className={styles.sectionMeta}>
                        {formatDate(featured.publishedAt ?? featured.createdAt, locale)}
                      </time>
                      <h2 className={styles.featuredTitle}>{featured.title}</h2>
                      {featured.excerpt ? (
                        <p className={styles.featuredExcerpt}>{featured.excerpt}</p>
                      ) : null}
                      <span className={styles.textAction}>{t('readTheFullGuide')}<ArrowRight size={18} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </section>
              ) : null}

              {rest.length > 0 ? (
                <section className={styles.postsSection}>
                  <div className={styles.sectionHeader}>
                    <h2 className={styles.sectionTitle}>
                      {page === 1 ? t('articlesChecklists') : t('latestArticles')}
                    </h2>
                    <span className={styles.sectionMeta}>{t('page')} {page} {t('articles')} {visibleRange.start}–{visibleRange.end} of {total}
                    </span>
                  </div>
                  <div className={styles.postGrid}>
                    {rest.map((post) => (
                      <BlogPostCard
                        key={post.id}
                        slug={post.slug}
                        title={post.title}
                        excerpt={post.excerpt}
                        coverImage={post.coverImage}
                        date={post.publishedAt ?? post.createdAt}
                      />
                    ))}
                  </div>
                </section>
              ) : null}

              {totalPages > 1 ? (
                <div className={styles.pagination}>
                  <Suspense fallback={null}>
                    <StorePagination currentPage={page} totalPages={totalPages} total={total} />
                  </Suspense>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
