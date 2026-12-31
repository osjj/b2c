import { canShowStorefrontLink } from '@/i18n/published-links'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FolderTree,
  HelpCircle,
  Layers3,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { extractCatalogSignals, getCategorySeoContent } from '@/lib/category-seo-content'
import { MiningOrderExample } from './mining-order-example'
import styles from './category-seo-content.module.css'

type CategoryLink = {
  name: string
  href: string
}

type ProductLink = {
  name: string
  href: string
}

type TopicClusterItem = {
  title: string
  description: string
  href: string
}

type CategorySeoContentProps = {
  category: {
    name: string
    slug: string
    description?: string | null
  }
  parent?: {
    name: string
    slug: string
  } | null
  productCount: number
  childCount: number
  relatedLinks: CategoryLink[]
  popularProductLinks: ProductLink[]
  publishedFrPaths?: ReadonlySet<string>
  productNames: string[]
}

export function CategorySeoContent({
  category,
  parent,
  productCount,
  childCount,
  relatedLinks,
  popularProductLinks,
  productNames,
  publishedFrPaths,
}: CategorySeoContentProps) {
  const t = useTranslations('Catalog')
  const locale = useLocale()
  const visible = (href: string) => !publishedFrPaths || canShowStorefrontLink(href, publishedFrPaths)
  const content = getCategorySeoContent(category, parent, locale)
  const catalogSignals = extractCatalogSignals(productNames, locale)
  const subcategoryClusterItems: TopicClusterItem[] = relatedLinks.slice(0, 4).map((item) => ({
    title: parent
      ? t('exploreArg1InArg2', { arg1: item.name, arg2: parent.name })
      : t('exploreArg1UnderArg2', { arg1: item.name, arg2: category.name }),
    description: parent
      ? t('compareArg1WithOtherOptionsInTheArg2', { arg1: item.name.toLowerCase(), arg2: parent.name.toLowerCase() })
      : t('compareArg1ForYourTeamSTasksAnd', { arg1: item.name.toLowerCase() }),
    href: item.href,
  }))
  const productClusterItems: TopicClusterItem[] = popularProductLinks.slice(0, 4).map((item) => ({
    title: t('viewArg1', { arg1: item.name }),
    description: t('openTheProductPageToReviewSpecificationsImages'),
    href: item.href,
  }))
  const architectureClusterItems: TopicClusterItem[] = parent && visible(`/categories/${parent.slug}`)
    ? [
        {
          title: t('returnToArg1', { arg1: parent.name }),
          description: t('compareMoreArg1OptionsForTheSameWorkplace', { arg1: parent.name.toLowerCase() }),
          href: `/categories/${parent.slug}`,
        },
      ]
    : []
  const topicClusterGroups = [
    {
      key: 'subcategories',
      title: parent ? t('relatedCategories') : t('subcategories'),
      icon: FolderTree,
      items: subcategoryClusterItems,
    },
    {
      key: 'products',
      title: t('productExamples'),
      icon: Sparkles,
      items: productClusterItems,
    },
    {
      key: 'architecture',
      title: t('parentCategory'),
      icon: Layers3,
      items: architectureClusterItems,
    },
  ].filter((group) => group.items.length > 0)

  return (
    <div className={styles.guide}>
      <section className={styles.lead}>
        <div>
          <p className={styles.eyebrow}>{content.eyebrow}</p>
          <h2>{content.leadTitle}</h2>
          <div className={styles.intro}>
            {content.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>

        <aside className={styles.facts}>
          <div className={styles.fact}>
            <ShieldCheck aria-hidden="true" />
            <div>
              <p className={styles.factLabel}>{t('productsInThisRange')}</p>
              <p>
                {t('listedCount', { count: productCount })}</p>
            </div>
          </div>

          <div className={styles.fact}>
            <Layers3 aria-hidden="true" />
            <div>
              <p className={styles.factLabel}>{t('compareProductTypes')}</p>
              <p>
                {childCount > 0
                  ? t('arg1ProductFamiliesToExplore', { arg1: childCount })
                  : t('reviewProductDetailsOrSendUsYourRequirements')}
              </p>
            </div>
          </div>

          <p className={styles.factNote}>
            {parent && visible(`/categories/${parent.slug}`) ? (
              <>{t('compareMoreOptionsIn')}{' '}
                <Link href={`/categories/${parent.slug}`}>{parent.name}</Link>{' '}{t('whenSelectingEquipmentForTheSameTeamOr')}</>
            ) : (
              t('compareProductFamilies')
            )}
          </p>
        </aside>
      </section>

      <div className={styles.comparison}>
        <section className={styles.panel}>
          <h2>{content.guideTitle}</h2>
          <ol className={styles.steps}>
            {content.guideSteps.map((step, index) => (
              <li key={step}>
                <span aria-hidden="true">{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className={styles.comparisonSide}>
          <section className={styles.panel}>
            <h2>{content.applicationsTitle}</h2>
            <ul className={styles.tags}>
              {content.applications.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className={styles.panel}>
            <h2>{content.differentiatorsTitle}</h2>
            <ul className={styles.checklist}>
              {content.differentiators.map((item) => (
                <li key={item}>
                  <CheckCircle2 aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {content.comparisonTable && (
        <section className={styles.panel} aria-labelledby="category-comparison-table-heading">
          <h2 id="category-comparison-table-heading">{content.comparisonTable.title}</h2>
          <p>{content.comparisonTable.intro}</p>
          <div className={styles.scrollHint}>
            <ArrowLeftRight aria-hidden="true" />
            {t('scrollToCompare')}
          </div>
          <div
            className={styles.tableWrap}
            role="region"
            aria-label={content.comparisonTable.title}
            tabIndex={0}
          >
            <table className={styles.comparisonTable}>
              <thead>
                <tr>
                  {content.comparisonTable.headers.map((header) => (
                    <th key={header} scope="col">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {content.comparisonTable.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, idx) =>
                      idx === 0 ? (
                        <th key={cell} scope="row">
                          {cell}
                        </th>
                      ) : (
                        <td key={`${row[0]}-${idx}`}>{cell}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(content.comparisonTable.guideHref || content.comparisonTable.ctaHref) && (
            <div className={styles.tableActions}>
              {content.comparisonTable.ctaHref && visible(content.comparisonTable.ctaHref) && content.comparisonTable.ctaLabel && (
                <Link href={content.comparisonTable.ctaHref} className={styles.tablePrimaryCta}>
                  {content.comparisonTable.ctaLabel}
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
              {content.comparisonTable.guideHref && visible(content.comparisonTable.guideHref) && content.comparisonTable.guideLabel && (
                <Link href={content.comparisonTable.guideHref} className={styles.tableSecondaryLink}>
                  {content.comparisonTable.guideLabel}
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </section>
      )}

      {parent?.slug === 'foot-protection' && category.slug === 'safety-rain-boots' && (
        <MiningOrderExample placement="footwear" />
      )}

      {catalogSignals.length > 0 && (
        <section className={styles.panel}>
          <h2>{category.name} {t('productHighlights')}</h2>
          <p>{t('exploreTheProductTypesAndNamedFeaturesShown')}</p>
          <ul className={styles.tags}>
            {catalogSignals.map((signal) => (
              <li key={signal}>{signal}</li>
            ))}
          </ul>
        </section>
      )}

      {topicClusterGroups.length > 0 && (
        <section className={styles.panel}>
          <h2>{t('relatedProductsAndCategories')}</h2>
          <p>{t('compareRelatedProductFamiliesAndIndividualModelsBefore')}</p>

          <div className={styles.related}>
            {topicClusterGroups.map((group) => {
              const Icon = group.icon

              return (
                <div key={group.key}>
                  <h3>
                    <Icon aria-hidden="true" />
                    {group.title}
                  </h3>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href}>
                          <div>
                            <strong>{item.title}</strong>
                            <p>{item.description}</p>
                          </div>
                          <ArrowRight aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className={styles.panel}>
        <h2 className={styles.faqTitle}>
          <HelpCircle aria-hidden="true" />
          {content.faqTitle}
        </h2>
        <div className={styles.faq}>
          {content.faqs.map((item) => (
            <details key={item.question}>
              <summary>
                {item.question}
                <ChevronDown aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
