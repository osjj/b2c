import { useLocale, useTranslations } from 'next-intl'
import { getPathname } from '@/i18n/navigation'
import { StorefrontLink as Link } from '@/i18n/StorefrontLink'
import {
  ArrowRight,
  Boxes,
  FileText,
  ShoppingBag,
  Tags,
  type LucideIcon,
} from 'lucide-react'
import { canShowStorefrontLink } from '@/i18n/published-links'
import type { BlogCommercialLink, BlogCommercialLinks, BlogFeaturedCategoryCard } from '@/lib/blog-commercial-links'
import styles from './blog-commercial-links-section.module.css'

interface BlogInlineCategoryCalloutProps {
  card: BlogFeaturedCategoryCard
  quoteCta?: BlogCommercialLink
}

export function BlogInlineCategoryCallout({ card, quoteCta }: BlogInlineCategoryCalloutProps) {
  return (
    <aside
      className={`${styles.featuredCategoryCard} ${styles.inlineCallout}`}
      aria-label={card.title}
      data-blog-inline-category={card.href}
    >
      <div className={styles.featuredCategoryCopy}>
        <p className={styles.featuredCategoryEyebrow}>{card.eyebrow}</p>
        <p className={styles.featuredCategoryTitle}>{card.title}</p>
        <p className={styles.featuredCategoryDesc}>{card.description}</p>
        {card.highlights.length > 0 && (
          <ul className={styles.featuredCategoryBadges}>
            {card.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
      <div className={styles.inlineCalloutActions}>
        <Link
          href={card.href}
          data-source={card.source}
          className={styles.featuredCategoryCta}
        >
          {card.ctaLabel}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        {quoteCta && (
          <Link
            href={quoteCta.href}
            data-source={quoteCta.source}
            className={styles.inlineQuoteLink}
          >
            {quoteCta.label}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </aside>
  )
}

interface BlogCommercialLinksSectionProps {
  publishedFrPaths?: ReadonlySet<string>
  links: BlogCommercialLinks | undefined
}

export function BlogCommercialLinksSection({ links, publishedFrPaths }: BlogCommercialLinksSectionProps) {
  const locale = useLocale()
  const t = useTranslations('Content')
  if (!links) {
    return null
  }

  const visible = (link: { href: string }) => !publishedFrPaths || canShowStorefrontLink(link.href, publishedFrPaths)
  const categories = links.categories.filter(visible)
  const products = links.products.filter(visible)
  const resources = links.resources?.filter(visible)
  const featuredCategory = links.featuredCategory && visible(links.featuredCategory) ? links.featuredCategory : undefined
  const showConstructionChecklist =
    links.solution.href !== '/solutions/ppe-safety-equipment-for-mining-quarrying'

  return (
    <section className={styles.section} aria-labelledby="article-related-ppe">
      <header className={styles.header}>
        <p className={styles.kicker}>{t('relatedPPE')}</p>
        <h2 id="article-related-ppe" className={styles.title}>{t('sourceThePPECoveredInThisGuide')}</h2>
        <p className={styles.intro}>{t('moveFromResearchToABuyerShortlistWith')}</p>
      </header>

      {featuredCategory && (
        <div className={styles.featuredCategoryCard}>
          <div className={styles.featuredCategoryCopy}>
            <p className={styles.featuredCategoryEyebrow}>{featuredCategory.eyebrow}</p>
            <h3 className={styles.featuredCategoryTitle}>{featuredCategory.title}</h3>
            <p className={styles.featuredCategoryDesc}>{featuredCategory.description}</p>
            {featuredCategory.highlights.length > 0 && (
              <ul className={styles.featuredCategoryBadges}>
                {featuredCategory.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
          <Link
            href={featuredCategory.href}
            data-source={featuredCategory.source}
            className={styles.featuredCategoryCta}
          >
            {featuredCategory.ctaLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className={styles.directory}>
        <div className={styles.column}>
          {visible(links.solution) && <div className={styles.group}>
            <SectionLabel icon={Boxes} label={t('solution')} />
            <ul className={styles.links}>
              <SourcingLink link={links.solution} />
            </ul>
          </div>}
          {(showConstructionChecklist || Boolean(resources?.length)) && (
            <div className={styles.group}>
              <SectionLabel icon={FileText} label={t('buyerResources')} />
              <ul className={styles.links}>
                {showConstructionChecklist && (
                  <li>
                    <a
                      data-download-asset="construction-ppe-checklist"
                      data-download-source="blog-commercial-links"
                      href="/downloads/construction-ppe-checklist.pdf"
                      className={styles.link}
                    >
                      <span>{t('downloadChecklist')}{locale !== 'en' && ' (EN)'}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </a>
                  </li>
                )}
                {resources?.map((resource) => (
                  <SourcingLink key={`${resource.href}-${resource.label}`} link={resource} />
                ))}
              </ul>
            </div>
          )}
        </div>

        {categories.length > 0 && (
          <div className={styles.group}>
            <SectionLabel icon={Tags} label={t('pPECategoriesMore')} />
            <ul className={styles.links}>
              {categories.map((category) => (
                <SourcingLink key={category.href} link={category} />
              ))}
            </ul>
          </div>
        )}

        {products.length > 0 && (
          <div className={`${styles.group} ${styles.shortlist}`}>
            <SectionLabel icon={ShoppingBag} label={t('buyerShortlist')} />
            <ul className={styles.links}>
              {products.map((product) => (
                <SourcingLink key={product.href} link={product} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

function SourcingLink({ link }: { link: BlogCommercialLink }) {
  const locale = useLocale()
  const downloadRoute = link.href.startsWith('/downloads/')
  const attachment = downloadRoute && /\.[a-z0-9]+(?:[?#]|$)/i.test(link.href)
  const ResourceLink = downloadRoute ? 'a' : Link
  const href = downloadRoute && !attachment ? getPathname({ href: link.href, locale }) : link.href
  return (
    <li>
      <ResourceLink href={href} {...(!downloadRoute && { prefetch: false })} data-source={link.source} className={styles.link}>
        <span>{link.label}{attachment && locale !== 'en' && ' (EN)'}</span>
        <ArrowRight size={15} aria-hidden="true" />
      </ResourceLink>
    </li>
  )
}

function SectionLabel({
  icon: Icon,
  label,
}: {
  icon: LucideIcon
  label: string
}) {
  return (
    <h3 className={styles.label}>
      <Icon size={15} aria-hidden="true" />
      {label}
    </h3>
  )
}
