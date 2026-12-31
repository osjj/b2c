import { localizedOpenGraph } from '@/lib/seo-alternates'
import { useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { isNonDefaultLocale } from '@/i18n/routing'
import { buildAlternatePaths } from '@/i18n/alternate-paths'
import { getPublishedLocalePaths } from '@/lib/published-fr-paths'
import { canShowStorefrontLink } from '@/i18n/published-links'
import { getLocaleParams } from '@/i18n/params'
import { getPageAlternates, getStorefrontBaseUrl } from '@/i18n/metadata'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { notFound } from 'next/navigation'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { ArrowLeft, ArrowRight, CalendarDays, Clock } from 'lucide-react'
import { cache } from 'react'
import { getBlogPostBySlug as readPost } from '@/actions/blog'
import { BlogCommercialLinksSection, BlogInlineCategoryCallout } from '@/components/store/blog/blog-commercial-links-section'
import { BlogContentRenderer } from '@/components/store/blog/blog-content-renderer'
import { getInlineProductCards } from '@/components/store/blog/inline-product-cards'
import { BlogTocNavigation } from '@/components/store/blog/blog-toc-navigation'
import { ProcurementBrief } from '@/components/store/procurement-brief'
import { getBlogCommercialLinks } from '@/lib/blog-commercial-links'
import { extractFaqFromContent } from '@/lib/blog-faq'
import { extractTocFromContent, stripHtml } from '@/lib/blog-toc'
import {
  getToolRecommendationsForBlog,
  shouldShowBlogToolShortcuts,
} from '@/lib/tool-recommendations'
import { formatDate } from '@/lib/utils'
import { getSiteUrl } from '@/lib/site-url'
import { ArticleJsonLd, BreadcrumbJsonLd, FaqJsonLd } from '@/components/seo'
import styles from '@/components/store/blog/blog-layout.module.css'

type Props = {
  params: Promise<{ locale: string; slug: string }>
}

type EditorContent = Parameters<typeof BlogContentRenderer>[0]['content']

export const revalidate = 3600
export const dynamic = 'force-static'

const getBlogPostBySlug = cache(readPost)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const post = await getBlogPostBySlug(slug, locale)

  if (!post) {
    return {
      title: t('articleNotFound'),
      description: t('theRequestedArticleCouldNotBeFound'),
    }
  }

  const alternates = getPageAlternates(`/blog/${slug}`, locale, post.availableLocales)

  const title = post.seoTitle || post.title
  const description =
    post.seoDescription || post.excerpt || t('readArg1OnOurBlog', { arg1: post.title })

  const keywords = post.seoKeywords
    ? post.seoKeywords.split(',').map((k) => k.trim()).filter(Boolean)
    : [post.title]

  return {
    title,
    description,
    keywords,
    openGraph: {
      ...localizedOpenGraph(locale, alternates.languages),
      title,
      description,
      url: alternates.canonical,
      type: 'article',
      publishedTime: (post.publishedAt ?? post.createdAt).toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      images: post.coverImage
        ? [{ url: post.coverImage, width: 1200, height: 630, alt: post.title }]
        : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: post.coverImage ? [post.coverImage] : [],
    },
    alternates,
  }
}

function estimateReadingTime(content: EditorContent): number {
  if (!content?.blocks?.length) return 1
  let words = 0
  for (const block of content.blocks) {
    const text =
      (block.data as { text?: string })?.text ??
      (Array.isArray((block.data as { items?: unknown }).items)
        ? ((block.data as { items: unknown[] }).items as unknown[])
            .map((it) => (typeof it === 'string' ? it : (it as { content?: string })?.content || ''))
            .join(' ')
        : '')
    words += stripHtml(String(text)).split(/\s+/).filter(Boolean).length
  }
  return Math.max(1, Math.round(words / 220))
}

export default async function BlogDetailPage({ params }: Props) {
  const { locale, slug } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const post = await getBlogPostBySlug(slug, locale)

  if (!post) {
    notFound()
  }

  const displayDate = post.publishedAt ?? post.createdAt
  const content = post.content as EditorContent
  const commercialLinks = getBlogCommercialLinks(slug, locale)
  const [inlineProducts, publishedFrPaths] = await Promise.all([
    getInlineProductCards(slug, content?.blocks ?? [], locale, commercialLinks?.products),
    isNonDefaultLocale(locale) ? getPublishedLocalePaths(locale) : undefined,
  ])
  const tocItems = extractTocFromContent(content)
  const faqItems = extractFaqFromContent(content)
  const readingMinutes = estimateReadingTime(content)
  const blocks = content?.blocks ?? []
  const articleAfterBlocks = new Map(inlineProducts ?? [])
  const inlineCategory = commercialLinks?.inlineCategory
  const featuredCategory = inlineCategory && (!publishedFrPaths || canShowStorefrontLink(inlineCategory.href, publishedFrPaths))
    ? inlineCategory
    : commercialLinks?.featuredCategory
  if (
    commercialLinks && featuredCategory
    && blocks.length >= 6
    && (!publishedFrPaths || canShowStorefrontLink(featuredCategory.href, publishedFrPaths))
  ) {
    const start = Math.round(blocks.length * 0.4) - 1
    const slotIndex = blocks.findIndex(
      (block, index) =>
        index >= start
        && !articleAfterBlocks.has(index)
        && ['paragraph', 'list', 'table'].includes(block.type),
    )
    if (slotIndex >= 0) {
      const inlineQuoteCta =
        commercialLinks.cta && (!publishedFrPaths || canShowStorefrontLink(commercialLinks.cta.href, publishedFrPaths))
          ? commercialLinks.cta
          : undefined
      articleAfterBlocks.set(
        slotIndex,
        <BlogInlineCategoryCallout card={featuredCategory} quoteCta={inlineQuoteCta} />,
      )
    }
  }
  const relatedTools = getToolRecommendationsForBlog({
    slug,
    title: post.title,
    excerpt: post.excerpt,
  }, locale)
  const showToolShortcuts = shouldShowBlogToolShortcuts(slug)
  const baseUrl = getStorefrontBaseUrl(locale)
  const postPath = `/blog/${post.slug}`
  const postUrl = `${baseUrl}${postPath}`
  const description =
    post.seoDescription || post.excerpt || t('readArg1OnTheLaifappeBlog', { arg1: post.title })
  const breadcrumbItems = [
    { name: t('home'), url: baseUrl },
    { name: 'Blog', url: `${baseUrl}/blog` },
    { name: post.title, url: postUrl },
  ]

  return (
    <div className={`${styles.page} ${styles.detailPage}`}>
      <PageAlternatePaths alternatePaths={buildAlternatePaths(postPath, post.availableLocales)} />
      <ArticleJsonLd
        locale={locale}
        type="BlogPosting"
        headline={post.title}
        description={description}
        url={postUrl}
        image={post.coverImage}
        datePublished={post.publishedAt ?? post.createdAt}
        dateModified={post.updatedAt}
        publisherLogoUrl={`${getSiteUrl()}/logo.png`}
      />
      <BreadcrumbJsonLd locale={locale} items={breadcrumbItems} />
      <FaqJsonLd locale={locale} items={faqItems} />
      <div className={styles.frame}>
        <nav aria-label={t('breadcrumb')} className={styles.breadcrumb}>
          <ol>
            <li><Link href="/">{t('home')}</Link></li>
            <li><Link href="/blog">{t('blog')}</Link></li>
            <li aria-current="page">{post.title}</li>
          </ol>
        </nav>

        <header className={styles.detailMasthead}>
          <p className={styles.eyebrow}>{t('safetyGuide')}</p>
          <h1 className={styles.detailTitle}>{post.title}</h1>
          {slug === 'construction-safety-footwear-guide' ? (
            <ProcurementBrief kind="footwear" locale={locale} publishedFrPaths={publishedFrPaths} />
          ) : (
            <>
              {slug === 'demolition-concrete-cutting-ppe-checklist' && (!publishedFrPaths || canShowStorefrontLink('/solutions/ppe-for-demolition-and-concrete-cutting-work', publishedFrPaths)) && (
                <Link className={styles.solidButton} style={{ marginTop: '0.75rem' }}
                  href="/solutions/ppe-for-demolition-and-concrete-cutting-work"
                  data-source="demolition-checklist">{t('viewContractorKitsAndRequestAQuote')} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
              {post.excerpt && <p className={styles.detailIntro}>{post.excerpt}</p>}
            </>
          )}
          <div className={styles.detailMeta}>
            <time dateTime={displayDate.toISOString()}>
              <CalendarDays size={15} aria-hidden="true" />
              {formatDate(displayDate, locale)}
            </time>
            <span>
              <Clock size={15} aria-hidden="true" />
              {readingMinutes} {t('minRead')}</span>
          </div>
        </header>

        <div className={styles.detailGrid} data-toc={tocItems.length > 0}>
          {tocItems.length > 0 ? (
            <aside className={styles.tocColumn}>
              <BlogTocNavigation items={tocItems} />
            </aside>
          ) : null}
          <article className={styles.detailArticle}>
            {post.coverImage ? (
              <div className={styles.detailCover}>
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  sizes="(max-width: 959px) 94vw, 72vw"
                  className={styles.coverImage}
                  quality={slug === 'construction-safety-footwear-guide' ? 60 : undefined}
                  priority
                  fetchPriority="high"
                />
              </div>
            ) : null}

            <div className={styles.articleBody}>
              {content?.blocks?.length ? (
                <div className={styles.readingSheet}>
                  <BlogContentRenderer slug={slug} locale={locale} publishedFrPaths={publishedFrPaths} imageLabel={t('articleIllustration')} tableLabel={t('articleTable')} content={content} afterBlocks={articleAfterBlocks.size > 0 ? articleAfterBlocks : undefined} />
                </div>
              ) : null}
              {commercialLinks || relatedTools.length > 0 ? (
                <div className={styles.resourceStack}>
                  {commercialLinks && (!publishedFrPaths || canShowStorefrontLink(commercialLinks.cta.href, publishedFrPaths)) && <BlogLightCta links={commercialLinks} />}
                  {showToolShortcuts ? <BlogPlanningTools tools={relatedTools} compact /> : null}
                  <BlogCommercialLinksSection links={commercialLinks} publishedFrPaths={publishedFrPaths} />
                  {!showToolShortcuts ? <BlogPlanningTools tools={relatedTools} /> : null}
                </div>
              ) : null}
              <BlogFooter />
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

function BlogPlanningTools({
  tools,
  compact = false,
}: {
  tools: ReturnType<typeof getToolRecommendationsForBlog>
  compact?: boolean
}) {
  const t = useTranslations('Content')
  if (tools.length === 0) {
    return null
  }

  return (
    <section className={styles.resourcePanel}>
      {compact ? (
        <h2 className={styles.resourceTitle}>{t('planningTools')}</h2>
      ) : (
        <>
          <p className={styles.resourceKicker}>{t('relatedTools')}</p>
          <h2 className={styles.resourceTitle}>{t('turnThisGuideIntoAFasterPPEShortlist')}</h2>
        </>
      )}
      <p className={styles.resourceCopy}>
        {compact
          ? t('useTheseToolsBeforeMovingFromThisGuide')
          : t('useTheMatchingToolsToCheckFootwearSizing')}
      </p>
      <ul className={styles.toolList}>
        {(compact ? tools.slice(0, 3) : tools).map((tool, index) => (
          <li key={tool.id}>
            <Link href={tool.href} className={styles.toolLink}>
              <span className={styles.toolNumber} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className={styles.toolText}>
                <span className={styles.toolMeta}>{tool.eyebrow}</span>
                <strong>{tool.title}</strong>
                {!compact ? <span className={styles.toolDescription}>{tool.description}</span> : null}
                {!compact ? <span className={styles.toolAction}>{tool.cta}</span> : null}
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function BlogLightCta({ links }: { links: ReturnType<typeof getBlogCommercialLinks> }) {
  const t = useTranslations('Content')
  if (!links) {
    return null
  }

  return (
    <section className={styles.buyerPanel}>
      <div>
        <h2 className={styles.resourceTitle}>{t('buyerNextStep')}</h2>
        <p className={styles.resourceCopy}>{t('turnThisGuideIntoASourcedPPEShortlist')}</p>
      </div>
      <Link href={links.cta.href} data-source={links.cta.source} className={styles.solidButton}>
        {links.cta.label}
        <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </section>
  )
}

function BlogFooter() {
  const t = useTranslations('Content')
  return (
    <div className={styles.detailFooter}>
      <Link
        href="/blog"
        className={styles.textAction}
      >
        <ArrowLeft size={16} aria-hidden="true" />{t('backToAllArticles')}</Link>
    </div>
  )
}
