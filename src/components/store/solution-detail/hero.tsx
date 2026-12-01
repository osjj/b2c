import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { formatUsageSceneLabel, type UsageScene } from '@/lib/usage-scenes'
import { ArrowDown, Shield } from 'lucide-react'
import styles from './solution-detail.module.css'

interface SolutionHeroProps {
  title: string
  excerpt?: string | null
  usageScenes: string[]
  coverImage?: string | null
  coverQuality?: number
  sectionLink?: { href: string; label: string }
  procurement?: ReactNode
}

export function SolutionHero({
  title,
  excerpt,
  usageScenes,
  coverImage,
  coverQuality,
  sectionLink,
  procurement,
}: SolutionHeroProps) {
  const locale = useLocale()
  const t = useTranslations('Content')
  return (
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        {!procurement && <p className={styles.eyebrow}>{t('basicInformation')}</p>}
        <h1 className={styles.heroTitle}>{title}</h1>
        {procurement ?? (excerpt ? <p className={styles.heroExcerpt}>{excerpt}</p> : null)}
        {!procurement && usageScenes.length > 0 ? (
          <div className={styles.heroScenes}>
            <Shield size={16} aria-hidden="true" />
            <span>
              {usageScenes.slice(0, 2).map((scene) => formatUsageSceneLabel(scene as UsageScene, locale)).join(' · ')}
              {usageScenes.length > 2 && ` +${usageScenes.length - 2}`}
            </span>
          </div>
        ) : null}
        {sectionLink ? (
          <a href={sectionLink.href} className={styles.heroJump}>
            {sectionLink.label}
            <ArrowDown size={17} aria-hidden="true" />
          </a>
        ) : null}
      </div>
      <div className={styles.heroMedia} data-has-image={Boolean(coverImage)}>
        {coverImage ? (
          <Image
            src={coverImage}
            alt={title}
            fill
            sizes="(max-width: 959px) calc(100vw - 2rem), 48vw"
            quality={coverQuality}
            className={styles.coverImage}
            priority
          />
        ) : (
          <span>{t('coverImageNotSet')}</span>
        )}
      </div>
    </section>
  )
}
