"use client"

import { useTranslations } from 'next-intl'
import type { CopyTranslator } from '@/i18n/messages'


import Image from "next/image"
import { useState } from "react"
import styles from "../information.module.css"

// News data
const getNewsItems = (t: CopyTranslator<'Static'>) => ([
  {
    id: "1",
    title: t('companySuccessfullyPassesIso90012015QualityManagementCertification'),
    category: t('companyNews'),
    date: "2024-12-20",
    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800",
    excerpt:
      t('afterRigorousAuditAndEvaluationOurCompanyHasSuccessfullyPassed'),
  },
  {
    id: "2",
    title: t('2024SafetyEquipmentIndustryDevelopmentTrendReportReleased'),
    category: t('industryNews'),
    date: "2024-12-15",
    image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800",
    excerpt:
      t('accordingToTheLatestIndustryDataTheSafetyEquipmentMarket'),
  },
  {
    id: "3",
    title: t('newProductLaunchAutoDarkeningWeldingHelmetSeries'),
    category: t('productNews'),
    date: "2024-12-10",
    image: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=800",
    excerpt:
      t('ourCompanyHasLaunchedANewSeriesOfAutoDarkening'),
  },
  {
    id: "4",
    title: t('winterSafetyEquipmentMaintenanceAndCareGuide'),
    category: t('technicalTips'),
    date: "2024-12-05",
    image: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800",
    excerpt:
      t('asTemperaturesDropInWinterSafetyEquipmentPerformanceCanBe'),
  },
  {
    id: "5",
    title: t('companySuccessfullyParticipatesInInternationalSafetyEquipmentExpo'),
    category: t('companyNews'),
    date: "2024-11-28",
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
    excerpt:
      t('ourCompanyShowcasedTheLatestProductsAndSolutionsAtThe'),
  },
  {
    id: "6",
    title: t('howToChooseTheRightSafetyHelmet'),
    category: t('technicalTips'),
    date: "2024-11-20",
    image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800",
    excerpt:
      t('theSelectionOfSafetyHelmetsDirectlyAffectsWorkerProtectionThis'),
  },
  {
    id: "7",
    title: t('digitalOrderingSystemOfficiallyLaunched'),
    category: t('companyNews'),
    date: "2024-11-15",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800",
    excerpt:
      t('ourCompanySNewDigitalOrderingSystemIsNowLive'),
  },
  {
    id: "8",
    title: t('safetyEquipmentTrendsInSmartManufacturing'),
    category: t('industryNews'),
    date: "2024-11-10",
    image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800",
    excerpt:
      t('withTheRapidDevelopmentOfSmartManufacturingTheSafetyEquipment'),
  },
])

const getCategories = (t: CopyTranslator<'Static'>) => ([t('all'), t('companyNews'), t('industryNews'), t('productNews'), t('technicalTips')])

export default function NewsList() {
  const t = useTranslations('Static')

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const filteredNews =
    selectedCategory === null
      ? getNewsItems(t)
      : getNewsItems(t).filter((item) => item.category === selectedCategory)

  return (
    <div className={styles.page}>
      <div className={styles.wide}>
        <header className={styles.newsHeading}>
          <div className={styles.heading}>
            <h1>{t('newsInsights')}</h1>
            <p>{t('stayInformedWithIndustryTrendsAndLatestUpdates')}</p>
          </div>
          <div className={styles.heroImage}>
            <Image
              src="https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1600"
              alt={t('newsInsights')}
              fill
              sizes="(max-width: 680px) 100vw, 42vw"
              priority
            />
          </div>
        </header>

        <div className={styles.filters} role="group" aria-label={t('newsCategory')}>
          {getCategories(t).map((category, index) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(index === 0 ? null : category)}
              className={styles.filter}
              aria-pressed={index === 0 ? selectedCategory === null : selectedCategory === category}
            >
              {category}
            </button>
          ))}
        </div>

        <section className={styles.newsGrid} aria-label={t('newsArticles')}>
          {filteredNews.map((item) => (
            <article key={item.id} className={styles.card}>
              <div className={styles.cardImage}>
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 680px) 100vw, (max-width: 940px) 50vw, 33vw"
                />
              </div>
              <div className={styles.cardBody}>
                <div className={styles.cardMeta}>
                  <span>{item.category}</span>
                  <time dateTime={item.date}>{item.date}</time>
                </div>
                <h2>{item.title}</h2>
                <p>{item.excerpt}</p>
                <button type="button" className={styles.readMore}>{t('readMore')}<span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  )
}
