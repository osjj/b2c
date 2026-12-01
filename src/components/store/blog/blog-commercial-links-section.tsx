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
import type { BlogCommercialLink, BlogCommercialLinks } from '@/lib/blog-commercial-links'
import styles from './blog-commercial-links-section.module.css'

interface BlogCommercialLinksSectionProps {
  publishedFrPaths?: ReadonlySet<string>
  links: BlogCommercialLinks | undefined
}

export function BlogCommercialLinksSection({ links, publishedFrPaths }: BlogCommercialLinksSectionProps) {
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
        <p className={styles.kicker}>Related PPE</p>
        <h2 id="article-related-ppe" className={styles.title}>Source the PPE covered in this guide</h2>
        <p className={styles.intro}>
          Move from research to a buyer shortlist with the matching solution page,
          category paths, selected PPE options, and RFQ next steps.
        </p>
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
            <SectionLabel icon={Boxes} label="Solution" />
            <ul className={styles.links}>
              <SourcingLink link={links.solution} />
            </ul>
          </div>}
          {(showConstructionChecklist || Boolean(resources?.length)) && (
            <div className={styles.group}>
              <SectionLabel icon={FileText} label="Buyer resources" />
              <ul className={styles.links}>
                {showConstructionChecklist && (
                  <li>
                    <Link
                      data-download-asset="construction-ppe-checklist"
                      data-download-source="blog-commercial-links"
                      href="/downloads/construction-ppe-checklist.pdf"
                      className={styles.link}
                    >
                      <span>Download checklist</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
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
            <SectionLabel icon={Tags} label="PPE categories" />
            <ul className={styles.links}>
              {categories.map((category) => (
                <SourcingLink key={category.href} link={category} />
              ))}
            </ul>
          </div>
        )}

        {products.length > 0 && (
          <div className={`${styles.group} ${styles.shortlist}`}>
            <SectionLabel icon={ShoppingBag} label="Buyer shortlist" />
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
  return (
    <li>
      <Link href={link.href} data-source={link.source} className={styles.link}>
        <span>{link.label}</span>
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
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
