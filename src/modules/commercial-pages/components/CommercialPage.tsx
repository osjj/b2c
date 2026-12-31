import type { Metadata } from 'next'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { ArrowDown, ArrowRight, Plus } from 'lucide-react'
import { BreadcrumbJsonLd, FaqJsonLd } from '@/components/seo'
import { commercialSlugs, getCommercialContent, type CommercialSlug } from '@/content/commercial-pages'
import { getPageUrl } from '@/i18n/metadata'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { aboutImageUrls, getHeroStats } from '@/modules/about-new/components/data'
import about from '@/modules/about-new/components/about-new.module.css'
import { QuoteRequestForm } from '@/modules/home-new/components/QuoteRequestForm'
import { OemGuide, QualityGuide, WholesaleGuide } from './OrderGuides'
import styles from './commercial-pages.module.css'

interface CommercialPageProps {
  slug: CommercialSlug
  locale: Locale
}

const photos = {
  'wholesale-ppe': { src: aboutImageUrls.baozhuang, alt: 'laifappePpePackingAndQualityInspectionArea' },
  'oem-custom-ppe': { src: aboutImageUrls.zhanshiting, alt: 'showroomAndStoreDisplay' },
  'quality-certifications': { src: aboutImageUrls.productionFloor, alt: 'laifappePpeProductionFloorInFoshan' },
} as const

export function getCommercialMetadata(slug: CommercialSlug, locale: Locale): Metadata {
  const { metaTitle, metaDescription } = getCommercialContent(locale)[slug]
  return {
    title: { absolute: metaTitle },
    description: metaDescription,
    openGraph: {
      type: 'website',
      siteName: 'Laifappe',
      title: metaTitle,
      description: metaDescription,
      images: [photos[slug].src],
    },
  }
}

export function CommercialPage({ slug, locale }: CommercialPageProps) {
  const t = useTranslations('About')
  const content = getCommercialContent(locale)
  const page = content[slug]
  const photo = photos[slug]
  const crumbs = [
    { name: t('home'), url: getPageUrl('/', locale) },
    { name: page.label, url: getPageUrl(`/${slug}`, locale) },
  ]

  return (
    <div className={`${about.page} ${styles.page}`}>
      <BreadcrumbJsonLd items={crumbs} locale={locale} />
      <FaqJsonLd items={page.faqs} locale={locale} />
      <div className={about.wrap}>
        <nav className={about.breadcrumb} aria-label={t('breadcrumb')}>
          <Link href="/">{t('home')}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{page.label}</span>
        </nav>

        <header className={`${about.hero} ${styles.hero}`}>
          <div className={about.heroCopy}>
            <p className={about.eyebrow}>{t('foshanChinaEst2003')}</p>
            <h1>{page.heading}</h1>
            <p className={about.description}>{page.intro}</p>
            <div className={about.heroActions}>
              <a className={about.button} href="#inquiry">{page.action}<ArrowRight size={17} aria-hidden /></a>
              <a className={`${about.button} ${about.buttonGhost}`} href="#resources">
                {page.shortcut}<ArrowDown size={17} aria-hidden />
              </a>
            </div>
          </div>
          <figure className={about.heroFigure}>
            <div className={about.heroPhoto}>
              <div>
                <Image src={photo.src} alt={t(photo.alt)} fill priority sizes="(max-width: 860px) 100vw, (min-width: 1440px) 800px, 57vw" />
              </div>
            </div>
            <figcaption>{t(photo.alt)}</figcaption>
          </figure>
        </header>

        {slug === 'wholesale-ppe' && <WholesaleGuide content={content} />}
        {slug === 'oem-custom-ppe' && <OemGuide content={content} />}
        {slug === 'quality-certifications' && <QualityGuide content={content} />}

        <section className={styles.faq}>
          <h2 className={styles.heading}>{content.faqTitle}</h2>
          <div>
            {page.faqs.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}<Plus size={20} aria-hidden /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="inquiry" className={`${about.quoteSection} ${styles.inquiry}`} data-quote-theme="industrial" tabIndex={-1}>
          <div className={styles.brief}>
            <p className={about.eyebrow}>{t('foshanGuangdongChina')}</p>
            <p>{page.inquiry}</p>
            <dl className={about.supplierStats}>
              {getHeroStats(t).map(({ label, value }) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </div>
          <QuoteRequestForm
            className={about.quoteFormPanel}
            eyebrow={page.label}
            title={page.action}
            source={`page-${slug}`}
            messageMaxLength={6000}
          />
        </section>
        <nav className={styles.related} aria-label={content.relatedTitle}>
          <p>{content.relatedTitle}</p>
          {commercialSlugs.filter(other => other !== slug).map(other => (
            <Link key={other} href={`/${other}`}>{content[other].label}<ArrowRight size={18} aria-hidden /></Link>
          ))}
        </nav>
      </div>
    </div>
  )
}
