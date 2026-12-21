import { localizedOpenGraph } from '@/lib/seo-alternates'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getBlogPageLocales, getPublishedBlogPage } from '@/lib/store-blog-data'
import { getStoreSolutionCards } from '@/lib/store-solution-cards'
import { buildAlternatePaths } from '@/i18n/alternate-paths'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { getPageAlternates } from '@/i18n/metadata'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { notFound } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { BlogIndustrySolutions } from '@/components/store/blog/blog-industry-solutions'
import { BlogPostCard } from '@/components/store/blog/blog-post-card'
import { StorePagination } from '@/components/store/store-pagination'
import {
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
  // Keep both fragment targets in the first render and validate before sending
  // a status code. The shared client navigation feedback owns the skeleton.
  const [listing, solutions, availableLocales] = await Promise.all([
    getPublishedBlogPage(locale, page),
    getStoreSolutionCards(locale),
    getBlogPageLocales(page),
  ])
  if (!listing) notFound()
  const { posts, total } = listing
  const totalPages = getStoreBlogTotalPages(total)

  const { featuredPost: featured, regularPosts: rest } = splitFeaturedBlogPost(posts, page)
  const visibleRange = getStoreBlogPageRange(page, posts.length, total)

  return (
    <div className={styles.page}>
      <PageAlternatePaths alternatePaths={buildAlternatePaths('/blog', availableLocales)} />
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
                <a href="#industry-solutions" className={styles.solidButton}>{t('industrySolutions')}</a>
              ) : null}
              <a href="#articles" className={solutions.length > 0 ? styles.outlineButton : styles.solidButton}>{t('articlesChecklists')}</a>
            </nav>
            <p className={styles.sectionMeta}>
              {t('articleCount', { count: total })}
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
                          priority={!solutions.length}
                        />
                      ) : (
                        <span className={styles.imageFallback}>{t('noCoverImage')}</span>
                      )}
                    </div>
                    <div className={styles.featuredCopy}>
                      <p className={styles.eyebrow}>{t('featuredGuide')}</p>
                      <time dateTime={featured.date.toISOString()} className={styles.sectionMeta}>
                        {formatDate(featured.date, locale)}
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
                    <span className={styles.sectionMeta}>{t('page')} {page} {t('articles')} {t('articleRange', { ...visibleRange, total })}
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
                        date={post.date}
                      />
                    ))}
                  </div>
                </section>
              ) : null}

              {totalPages > 1 ? (
                <div className={styles.pagination}>
                  <Suspense fallback={null}>
                    <StorePagination resultsId="articles" currentPage={page} totalPages={totalPages} total={total} />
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
