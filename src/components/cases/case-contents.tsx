'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Link } from '@/i18n/navigation'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import { caseNumber } from './case-format'
import styles from './cases.module.css'

function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function CaseContents({ chapters }: { chapters: { placement: string; title: string }[] }) {
  const t = useTranslations('Content')
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const anchor = useSyncExternalStore(subscribeToHash, () => window.location.hash.slice(1), () => '')
  const activeChapter = chapters.find(({ placement }) => placement === anchor) ?? chapters[0]

  useEffect(() => {
    const details = detailsRef.current
    const container = details?.closest('[data-case-page]')
    if (!details || !container) return
    let wasWide: boolean | undefined
    const synchronize = (width: number) => {
      const isWide = width > 700
      if (isWide === wasWide) return
      details.open = isWide
      wasWide = isWide
    }
    synchronize(container.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => synchronize(entry.contentRect.width))
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return (
    <aside className={styles.contents}>
      {chapters.length > 0 ? (
        <details ref={detailsRef} className={styles.contentsDetails}>
          <summary className={styles.contentsSummary}><span>{t('inThisCase')} <span className={styles.contentsCount}>{chapters.length} sections</span></span><ChevronDown size={17} aria-hidden="true" /></summary>
          <nav aria-label={t('caseContents')}>
            <span className={`${styles.eyebrow} ${styles.contentsHeading}`}>{t('iNTHISCASE')}</span>
            <ol>{chapters.map((chapter, index) => <li key={chapter.placement}><a href={`#${chapter.placement}`} aria-current={chapter === activeChapter ? 'location' : undefined}><span className={styles.contentsNumber}>{caseNumber(index)}</span><span>{chapter.title}</span></a></li>)}</ol>
            <Link href="/cases" className={styles.backLink}><ArrowLeft size={15} aria-hidden="true" /> {t('allProcurementCases')}</Link>
          </nav>
        </details>
      ) : <Link href="/cases" className={styles.backLink}><ArrowLeft size={15} aria-hidden="true" /> {t('allProcurementCases')}</Link>}
    </aside>
  )
}
