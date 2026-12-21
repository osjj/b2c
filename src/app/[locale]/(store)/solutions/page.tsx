import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { nonDefaultLocales } from '@/i18n/routing'
import { createPageMetadata } from '@/i18n/metadata'
import { Suspense } from 'react'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { Link } from '@/i18n/navigation'
import {
  ArrowRight,
  Award,
  Building2,
  ChevronDown,
  ChevronRight,
  Eye,
  Factory,
  FileText,
  Footprints,
  Globe2,
  Hand,
  HardHat,
  LayoutGrid,
  Pickaxe,
  Shield,
  Shirt,
  Truck,
  Users,
  Wind,
} from 'lucide-react'
import { getNavigationCategories } from '@/modules/home-new/lib/navigation-data'
import { PageAlternatePaths } from '@/modules/home-new/components/PageAlternatePaths'
import { getStoreSolutionCards } from '@/lib/store-solution-cards'
import { RequestQuoteButton } from '@/components/store/request-quote-button'
import { StorePagination } from '@/components/store/store-pagination'
import { buildStoreSolutionCategories } from '@/lib/store-solution-categories'
import {
  getSolutionArchive,
  getStoreSolutionsPageConfig,
  getStoreSolutionsTotalPages,
  normalizeSolutionsPage,
} from '@/lib/store-solutions-pagination'
import { formatUsageSceneLabel, USAGE_SCENES } from '@/types/solution'
import styles from './solutions-index.module.css'

export const generateMetadata = createPageMetadata('/solutions', async locale => {
  const t = await getTranslations({ locale, namespace: 'Content' })
  const title = t('solutionsMetaTitle')
  const description = t('solutionsMetaDescription')
  return {
    title, description,
    openGraph: { title, description, type: 'website' },
    twitter: { title, description, card: 'summary_large_image' },
    keywords: t('solutionsMetaKeywords').split(', '),
  }
})

const heroImage = 'https://shop.laifappe.com/homepage/hero/hero04-e302dc0bc7.webp'

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  HardHat,
  Hand,
  Footprints,
  Eye,
  Shield,
  Wind,
  Shirt,
}

export default async function SolutionsPage({
  params: routeParams,
  searchParams,
}: {
  params: LocalePageProps['params']
  searchParams: Promise<{ page?: string; scene?: string | string[] }>
}) {
  const { locale } = await getLocaleParams(routeParams)
  setRequestLocale(locale)
  const t = await getTranslations('Content')
  const params = await searchParams
  const page = normalizeSolutionsPage(params.page)
  const sceneFilter = USAGE_SCENES.find(scene => scene === params.scene)
  const pageConfig = getStoreSolutionsPageConfig(page)

  const [cards, categories, translatedPaths] = await Promise.all([
    getStoreSolutionCards(locale),
    getNavigationCategories(locale),
    Promise.all(nonDefaultLocales.map(async target => {
      // A translated archive can be shorter. Preserve the filter on page one
      // when the requested page has no equivalent in the target language.
      if (page === 1 || target === locale) return [target, '/solutions'] as const
      const otherCards = await getStoreSolutionCards(target)
      const path = getSolutionArchive(otherCards, page, sceneFilter).solutions.length
        ? '/solutions'
        : `/solutions${sceneFilter ? '?scene=' + sceneFilter : ''}#all-solutions`
      return [target, path] as const
    })),
  ])
  const { solutions, total } = getSolutionArchive(cards, page, sceneFilter)
  const totalPages = getStoreSolutionsTotalPages(total)
  if (page > 1 && page > totalPages) notFound()

  const priorityHubs = [
    {
      title: t('constructionPPEHub'),
      description:
        t('buildSiteReadyPPEPlansAroundConstructionHazards'),
      highlights: [t('headProtection'), t('fallProtection'), t('hiVisApparel')],
      href: '/solutions/construction-site-ppe-solution',
      image: 'https://shop.laifappe.com/solutions/ppe-for-steel-structure-installation-work-cover-1772011042333.webp',
      imageAlt: t('constructionCrewInstallingStructuralSteelWhileWearingSite'),
      imagePosition: 'object-[center_34%]',
      Icon: Building2,
    },
    {
      title: t('miningQuarryingPPEHub'),
      description:
        t('planQuarryAndMinePPEAroundDustImpact'),
      highlights: [t('respiratoryPlanning'), t('eyeProtection'), t('hearingProtection')],
      href: '/solutions/ppe-safety-equipment-for-mining-quarrying',
      image: 'https://shop.laifappe.com/solutions/ppe-safety-equipment-for-mining-quarrying-cover-1772443454027.webp',
      imageAlt: t('miningAndQuarryPPEForDrillingCrushingHaul'),
      imagePosition: 'object-[center_74%]',
      Icon: Pickaxe,
    },
  ] as const
  const visibleHubs = priorityHubs.flatMap((hub) => {
    const card = cards.find(({ slug }) => hub.href === `/solutions/${slug}`)
    if (!card) return []
    return [locale !== 'en' ? { ...hub, title: card.title, description: card.excerpt ?? '', imageAlt: card.title } : hub]
  })
  const solutionCategories = buildStoreSolutionCategories(categories)
  const allScenes = USAGE_SCENES.map((scene) => [scene, formatUsageSceneLabel(scene, locale)] as const)
  const primaryScenes = allScenes.slice(0, 5)
  const additionalScenes = allScenes.slice(5)
  const activeSceneLabel = sceneFilter
    ? formatUsageSceneLabel(sceneFilter, locale)
    : t('allSolutions')
  const totalSolutionCount = sceneFilter ? total : total + visibleHubs.length
  const solutionIndexStart = pageConfig.skip + 1
  const browseCountLabel = sceneFilter
    ? t('arg1MatchingSolutions', { arg1: total })
    : t('arg1AdditionalSolutions', { arg1: total })

  return (
    <div className={styles.page}>
      <PageAlternatePaths alternatePaths={{ en: '/solutions', ...Object.fromEntries(translatedPaths) }} />
      <div className={styles.frame}>
        <nav aria-label={t('breadcrumb')} className={styles.breadcrumb}>
          <Link href="/">{t('home')}</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{t('solutions')}</span>
        </nav>

        <section aria-labelledby="solutions-title">
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <p className={styles.kicker}>{t('industrySolutions')}</p>
              <p className={styles.heroEyebrow}>{t('procurementReadyPPEPaths')}</p>
              <h1 id="solutions-title">{t('pPESolutionsBuiltAround')} <span>{t('realWork')}</span></h1>
              <p className={styles.heroDescription}>{t('matchWorkplaceHazardsToPracticalPPECategoriesDocumentation')}</p>
              <RequestQuoteButton className={styles.solidAction}>
                <FileText size={17} aria-hidden="true" />{t('getAQuote')}</RequestQuoteButton>
            </div>

            <div className={styles.heroMedia}>
              <Image
                src={heroImage}
                alt=""
                fill
                priority
                sizes="(max-width: 819px) 94vw, 50vw"
                className={styles.heroImage}
              />
            </div>
          </div>

          <div className={styles.heroStats}>
            <HeroStat icon={Shield} value={locale === 'en' ? String(totalSolutionCount) + '+' : String(totalSolutionCount)} label={t('solutions')} />
            <HeroStat icon={LayoutGrid} value={String(solutionCategories.length)} label={t('categories')} />
            <HeroStat icon={Globe2} value="50+" label={t('countries')} />
          </div>
        </section>

        {visibleHubs.length > 0 && <section className={styles.section} aria-labelledby="solution-hubs-title">
          <div className={styles.sectionHead}>
            <h2 id="solution-hubs-title">{t('priorityIndustryHubs')}</h2>
            <a href="#all-solutions" className={styles.textAction}>{t('browseAllSolutions')}<ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>

          <div className={styles.hubGrid}>
            {visibleHubs.map((hub, index) => (
              <Link
                className={styles.hubCard}
                prefetch={false}
                href={hub.href}
                key={hub.href}
                aria-label={'Open ' + hub.title}
              >
                <div className={styles.hubMedia}>
                  <Image
                    src={hub.image}
                    alt={hub.imageAlt}
                    fill
                    sizes="(max-width: 839px) 94vw, 46vw"
                    className={styles.hubImage + ' ' + hub.imagePosition}
                  />
                  <span className={styles.hubNumber} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className={styles.hubCopy}>
                  <span className={styles.hubIcon}><hub.Icon size={20} aria-hidden="true" /></span>
                  <h3>{hub.title}</h3>
                  <p>{hub.description}</p>
                  <ul className={styles.hubHighlights}>
                    {hub.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                  </ul>
                  <span className={styles.cardAction}>{t('openHub')} <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>}

        <section id="all-solutions" className={styles.section} aria-labelledby="explore-solutions-title">
          <div className={styles.archiveHeader}>
            <div>
              <h2 id="explore-solutions-title">{t('exploreSolutions')}</h2>
              <p className={styles.resultCount}>{t('showing')} <strong>{activeSceneLabel}</strong>
                <span className={styles.resultDivider} aria-hidden="true">/</span>
                {browseCountLabel}
              </p>
            </div>

            <nav className={styles.sceneNav} aria-label={t('filterSolutionsByWorkScene')}>
              <SceneFilter href="/solutions" active={!sceneFilter} label={t('allSolutions')} />
              {primaryScenes.map(([value, label]) => (
                <SceneFilter
                  href={'/solutions?scene=' + value}
                  active={sceneFilter === value}
                  label={label}
                  key={value}
                />
              ))}
              <details className={styles.moreScenes}>
                <summary className={styles.sceneFilter}>{t('more')} <ChevronDown size={15} aria-hidden="true" />
                </summary>
                <div className={styles.additionalScenes}>
                  {additionalScenes.map(([value, label]) => (
                    <SceneFilter
                      href={'/solutions?scene=' + value}
                      active={sceneFilter === value}
                      label={label}
                      key={value}
                    />
                  ))}
                </div>
              </details>
            </nav>
          </div>

          {solutions.length === 0 ? (
            <div className={styles.empty}>
              <Shield size={34} aria-hidden="true" />
              <h3>{t('noSolutionsFound')}</h3>
              <p>{t('tryAnotherWorkSceneOrBrowseAllSolutions')}</p>
              <Link href="/solutions" className={styles.outlineAction}>{t('viewAllSolutions')}</Link>
            </div>
          ) : (
            <>
              <div className={styles.archiveGrid}>
                {solutions.map((solution, index) => (
                  <Link
                    className={styles.archiveCard}
                    prefetch={false}
                    href={'/solutions/' + solution.slug}
                    key={solution.id}
                  >
                    <div className={styles.archiveMedia}>
                      {solution.coverImage ? (
                        <Image
                          src={solution.coverImage}
                          alt={solution.title}
                          fill
                          sizes="(max-width: 639px) 94vw, (max-width: 1079px) 46vw, 31vw"
                          className={styles.archiveImage}
                        />
                      ) : (
                        <span className={styles.archivePlaceholder}><Shield size={38} aria-hidden="true" /></span>
                      )}
                      <span className={styles.archiveNumber}>
                        #{String(solutionIndexStart + index).padStart(2, '0')}
                      </span>
                    </div>
                    <div className={styles.archiveCopy}>
                      <p className={styles.archiveScene}>
                        {solution.usageScenes[0]
                          ? formatUsageSceneLabel(solution.usageScenes[0] as (typeof USAGE_SCENES)[number], locale)
                          : t('general')}
                      </p>
                      <h3>{solution.title}</h3>
                      {solution.excerpt ? <p className={styles.archiveExcerpt}>{solution.excerpt}</p> : null}
                      <span className={styles.cardAction}>{t('viewSolution')} <ArrowRight size={16} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className={styles.archiveFooter}>
                {totalPages > 1 ? (
                  <Suspense fallback={null}>
                    <StorePagination
                      resultsId="all-solutions"
                      currentPage={pageConfig.page}
                      totalPages={totalPages}
                      total={total}
                    />
                  </Suspense>
                ) : null}
                <Link href="/products" className={styles.outlineAction}>{t('viewAllProducts')} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </>
          )}
        </section>

        {solutionCategories.length > 0 && <section className={styles.section} aria-labelledby="solution-categories-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="solution-categories-title">{t('pPECategories')}</h2>
              <p>{t('moveFromIndustryPlanningToHeadToToe')}</p>
            </div>
            <Link href="/categories" className={styles.textAction}>{t('viewAllCategories')} <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.categoryGrid}>
            {solutionCategories.map((category) => {
              const IconComponent = iconMap[category.icon] || Shield
              return (
                <Link
                  className={styles.categoryLink}
                  prefetch={false}
                  href={'/categories/' + category.slug}
                  key={category.slug}
                >
                  <span className={styles.categoryIcon}>
                    <IconComponent className={styles.categorySvg} aria-hidden="true" />
                  </span>
                  <span>{category.label}</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </Link>
              )
            })}
          </div>
        </section>}

        <section className={styles.quotePanel} aria-labelledby="solutions-quote-title">
          <div className={styles.quoteRow}>
            <div className={styles.quoteCopy}>
              <span className={styles.quoteIcon}><Shield size={25} aria-hidden="true" /></span>
              <div>
                <h2 id="solutions-quote-title">{t('readyToBuildARoleBasedPPEPlan')}</h2>
                <p>{t('shareTheWorksiteTasksStandardsSizesAndDelivery')}</p>
              </div>
            </div>
            <div className={styles.quoteActions}>
              <RequestQuoteButton className={styles.solidAction}>
                <FileText size={17} aria-hidden="true" />{t('getQuote')}</RequestQuoteButton>
              <Link href="/products" className={styles.quoteCatalog}>{t('viewCatalog')}</Link>
            </div>
          </div>
          <div className={styles.trustItems}>
            <TrustItem icon={Award} text={t('standardsDocumentation')} />
            <TrustItem icon={Factory} text={t('oEMODMAvailable')} />
            <TrustItem icon={Truck} text={t('globalShipping')} />
            <TrustItem icon={Users} text={t('itemHourResponse')} />
          </div>
        </section>
      </div>
    </div>
  )
}

function HeroStat({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>
  value: string
  label: string
}) {
  return (
    <div className={styles.heroStat}>
      <Icon className={styles.statIcon} aria-hidden="true" />
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

function SceneFilter({ href, active, label }: { href: string; active: boolean; label: string }) {
  if (active) return <a href="#all-solutions" aria-current="page" className={styles.sceneFilter}>{label}</a>
  return <Link href={href + '#all-solutions'} prefetch={false} className={styles.sceneFilter}>{label}</Link>
}

function TrustItem({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>
  text: string
}) {
  return (
    <span className={styles.trustItem}>
      <Icon className={styles.trustIcon} aria-hidden="true" />
      {text}
    </span>
  )
}
