import { StorefrontLink as Link } from '@/i18n/StorefrontLink'
import { Suspense } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { getPublishedCase } from '@/lib/cases/data'
import { getProcurementBrief, type ProcurementBriefKind } from '@/lib/procurement-brief'
import styles from './procurement-brief.module.css'

async function MiningCase() {
  const caseStudy = await getPublishedCase('south-africa-mining-ppe-procurement-2026').catch(() => {
    console.error('Unable to load the published South Africa mining case')
    return null
  })
  if (!caseStudy) return null

  return (
    <aside className={styles.case} data-procurement-case>
      <Link href={`/cases/${caseStudy.slug}`}>
        {caseStudy.title}
        <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
      <p>{caseStudy.summary}</p>
    </aside>
  )
}

export function ProcurementBrief({ kind }: { kind: ProcurementBriefKind }) {
  const brief = getProcurementBrief(kind)
  return (
    <div className={styles.brief} data-procurement-brief={kind}>
      <div className={styles.heading}>
        <h2>Compliance checklist</h2>
        <Link className={styles.quote} href={`/quote?source=${brief.source}`} data-source={brief.source}>
          Get Bulk Quote <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <ul className={styles.checks}>
        {brief.checks.map((check) => <li key={check}>{check}</li>)}
      </ul>
      <div className={styles.shortlist}>
        <h3>{kind === 'footwear' ? 'Styles to compare' : 'Crew shortlist'}</h3>
        <ul>
          {brief.products.map(({ label, href }) => (
            <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>
          ))}
        </ul>
      </div>
      {kind === 'mining' && <Suspense fallback={null}><MiningCase /></Suspense>}
    </div>
  )
}
