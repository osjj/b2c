import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { ChevronDown } from 'lucide-react'
import type { buildProductCategoryNavigation } from '@/lib/product-category-navigation'
import styles from './catalog-listing.module.css'

export function ProductCategoryNavigation({
  categories,
  activeHref = '/products',
}: {
  categories: ReturnType<typeof buildProductCategoryNavigation>
  activeHref?: string
}) {
  const t = useTranslations('Catalog')
  const entries = [{ name: t('allProducts'), href: '/products' }, ...categories]
  const activeEntry = entries
    .filter(({ href }) => activeHref === href || activeHref.startsWith(`${href}/`))
    .reduce<(typeof entries)[number] | undefined>(
      (current, entry) => !current || entry.href.length > current.href.length ? entry : current,
      undefined,
    )

  const links = (
    <ul className={styles.categoryNavLinks}>
      {entries.map(({ href, name }) => (
        <li key={href}>
          <Link href={href} prefetch={false} aria-current={href === activeEntry?.href ? 'page' : undefined}>
            {name}
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <aside className={styles.categoryRail}>
      <nav className={styles.desktopCategoryNav} aria-label={t('productCategories')}>
        <p className={styles.categoryNavHeading}>{t('productCategoriesMore')}</p>
        {links}
      </nav>
      <details className={styles.mobileCategoryNav} open>
        <summary>
          <span className={styles.categoryNavHeading}>{t('productCategoriesMore')}</span>
          <span className={styles.currentCategory}>
            {activeEntry?.name}
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </summary>
        <nav aria-label={t('productCategories')}>{links}</nav>
      </details>
    </aside>
  )
}
