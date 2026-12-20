import { useTranslations } from 'next-intl'
import type { Solution } from '@prisma/client'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { ArrowRight } from 'lucide-react'
import styles from './blog-layout.module.css'

type SolutionSummary = Pick<Solution, 'id' | 'slug' | 'title' | 'excerpt' | 'coverImage'>

export function BlogIndustrySolutions({ solutions }: { solutions: SolutionSummary[] }) {
  const t = useTranslations('Content')
  if (solutions.length === 0) return null

  const PRIORITY_HUBS = [
    {
      slug: 'construction-site-ppe-solution',
      title: t('constructionPPEHubMore'),
      description:
        t('reviewConstructionHazardsPPECategoriesTaskChecklistsAnd'),
      features: [t('solutionOverview'), t('taskChecklists'), t('productCategories'), t('rFQResources')],
      action: 'Open construction hub',
    },
    {
      slug: 'ppe-safety-equipment-for-mining-quarrying',
      title: t('miningQuarryingPPEHubMore'),
      description:
        t('compareTaskWorkAreaDustNoiseAndFootwear'),
      features: [t('taskChecklist'), t('workAreaGuide'), t('exposureGuides'), t('buyerResources')],
      action: 'Open mining hub',
    },
  ] as const
  const hubs = PRIORITY_HUBS.flatMap((hub) => {
    const solution = solutions.find((item) => item.slug === hub.slug)
    return solution ? [{ ...hub, solution }] : []
  })
  const otherSolutions = solutions.filter(
    (solution) => !hubs.some((hub) => hub.slug === solution.slug),
  )

  return (
    <section
      id="industry-solutions"
      aria-labelledby="industry-solutions-heading"
      className={styles.industrySection}
    >
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="industry-solutions-heading" className={styles.sectionTitle}>{t('industrySolutions')}</h2>
          <p className={styles.sectionDescription}>{t('selectAWorkSettingToReviewHazardsPPE')}</p>
        </div>
        <span className={styles.sectionMeta}>
          {solutions.length} {t('industryGuide')}{solutions.length === 1 ? '' : 's'}
        </span>
      </div>

      {hubs.length > 0 ? (
        <div className={styles.hubGrid}>
          {hubs.map((hub, index) => (
            <Link
              key={hub.slug}
              href={`/solutions/${hub.slug}`}
              aria-label={hub.title}
              className={styles.hubCard}
              data-with-image={Boolean(hub.solution.coverImage)}
            >
              {hub.solution.coverImage ? (
                <div className={styles.hubMedia}>
                  <Image
                    src={hub.solution.coverImage}
                    alt={hub.solution.title}
                    fill
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                    sizes="(max-width: 639px) 94vw, (max-width: 1199px) 46vw, 22vw"
                    className={styles.coverImage}
                  />
                </div>
              ) : null}
              <div className={styles.hubCopy}>
                <p className={styles.sectionMeta}>{t('industryHub')}</p>
                <h3 className={styles.hubTitle}>{hub.title}</h3>
                <p className={styles.hubDescription}>{hub.description}</p>
                <ul className={styles.hubFeatures}>
                  {hub.features.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <span className={styles.textAction}>
                  {hub.action}
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {otherSolutions.length > 0 ? (
        <details className={styles.moreGuides} open={hubs.length === 0}>
          <summary>
            {hubs.length > 0 ? t('moreIndustryGuides') : t('browseIndustryGuides')}
            <span>({otherSolutions.length})</span>
          </summary>
          <div className={styles.solutionGrid}>
            {otherSolutions.map((solution) => (
              <Link
                key={solution.id}
                href={`/solutions/${solution.slug}`}
                className={styles.solutionLink}
              >
                <h3 className={styles.solutionTitle}>{solution.title}</h3>
                {solution.excerpt ? <p className={styles.solutionExcerpt}>{solution.excerpt}</p> : null}
                <span className={styles.textAction}>{t('viewSolution')}<ArrowRight size={16} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </details>
      ) : null}
    </section>
  )
}
