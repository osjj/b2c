'use client'

import { useEffect, useOptimistic } from 'react'
import { useTranslations } from 'next-intl'
import { navigationStart, type NavigationTarget } from '@/i18n/navigation-feedback'
import styles from './navigation-feedback.module.css'

export function NavigationFeedback() {
  const [pending, show] = useOptimistic<NavigationTarget | null>(null)
  const t = useTranslations('Common')

  useEffect(() => {
    const start = (event: Event) => {
      if (event instanceof CustomEvent && (event.detail === 'blog' || event.detail === 'page')) {
        show(event.detail)
      }
    }
    window.addEventListener(navigationStart, start)
    return () => window.removeEventListener(navigationStart, start)
  }, [show])

  if (!pending) return null

  return (
    <div className={styles.feedback} data-navigation-pending={pending} role="status">
      <div className={styles.track} aria-hidden="true" />
      <div className={styles.notice}>
        {pending === 'blog' ? t('loadingBlog') : t('loadingPage')}
        {pending === 'blog' && (
          <div className={styles.preview} aria-hidden="true">
            <span />
            <span />
          </div>
        )}
      </div>
    </div>
  )
}
