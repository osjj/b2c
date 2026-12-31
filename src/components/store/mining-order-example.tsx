import { ArrowUpRight } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { getPublishedCase } from '@/lib/cases/data'
import { miningOrderLines, miningOrderPath, miningOrderSlug, type MiningOrderPlacement } from '@/lib/cases/mining-order'
import styles from './mining-order-example.module.css'

interface MiningOrderExampleProps {
  placement: MiningOrderPlacement
}

export async function MiningOrderExample({ placement }: MiningOrderExampleProps) {
  const locale = await getLocale()
  const order = await getPublishedCase(miningOrderSlug, locale).catch(() => {
    console.error('Unable to load the published mining order example')
    return null
  })
  if (!order) return null
  const lines = miningOrderLines(placement, order.procurement)
  if (!lines.length) return null

  const t = await getTranslations('Content')
  const title = t(`miningOrder.${placement}`)
  const number = new Intl.NumberFormat(locale)
  return (
    <aside className={styles.example} aria-label={title} data-mining-order={placement}>
      <Link href={miningOrderPath} unpublishedLabel={title} prefetch={false} className={styles.link}>
        {title}<ArrowUpRight size={20} aria-hidden />
      </Link>
      <dl>
        {lines.map(({ name, quantity, unit, note, href }) => (
          <div key={`${href}-${name}`}>
            <dt>{name}</dt>
            <dd>
              <strong>{number.format(quantity)} {unit}</strong>
              {placement === 'oem' && note && <span>{note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}
