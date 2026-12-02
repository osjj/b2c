'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { ArrowRight, Check, Download, PackageCheck } from 'lucide-react'
import { FOOTWEAR_SYSTEMS, type AllocationPlan } from '@/lib/footwear-size-allocation'
import theme from '../tools-theme.module.css'
import styles from './allocation.module.css'

interface AllocationResultsProps {
  plan: AllocationPlan
  overrides: Record<string, string>
  onOverride: (key: string, value: string) => void
  onExport: () => void
  onInquiry: () => void
  exporting: boolean
}


export function AllocationResults({ plan, overrides, onOverride, onExport, onInquiry, exporting }: AllocationResultsProps) {
  const { labels, text, locale } = useToolCopy()
  const count = (value: number) => value.toLocaleString(locale)
  const usable = plan.valid && plan.rows.length > 0
  const adjusted = plan.rows.filter(row => row.overridden).length

  return (
    <section data-tool-results className={`${theme.results} ${styles.resultPanel}`} aria-labelledby="allocation-results-title">
      <div className={styles.panelHeading}>
        <div className={styles.headingGroup}><span className={styles.step}>02</span><div><p className={styles.eyebrow}>{labels.reviewYourOrder}</p><h2 id="allocation-results-title">{labels.theFinalSizeBreakdown}</h2></div></div>
        <span className={`${styles.statusBadge} ${usable ? styles.readyBadge : ''}`}>{usable ? <><Check size={14} aria-hidden="true" /> {labels.readyToReview}</> : labels.awaitingValidCounts}</span>
      </div>

      <div className={styles.summary} aria-label={labels.orderTotals}>
        <div><span>{labels.baseDemand}</span><strong>{text(usable ? count(plan.totals.workers) : '—')}</strong><span>{labels.pairsRequested}</span></div>
        <div><span>{labels.finalSparePairs}</span><strong>{text(usable ? count(plan.totals.spares) : '—')}</strong><span>{labels.aboveBaseDemand}</span></div>
        <div className={styles.orderTotal}><span>{labels.finalOrder}</span><strong>{text(usable ? count(plan.totals.order) : '—')}</strong><span>{labels.pairsToPurchase}</span></div>
      </div>

      {plan.rows.length > 0 ? (
        <>
          <p className={styles.resultHelp}>{labels.duplicatesAreCombinedBeforeSparePairsAreRounded}</p>
          <div className={styles.tableScroll} role="region" aria-label={labels.groupedFootwearOrderWithEditableFinalQuantities} tabIndex={0}>
            <table className={styles.resultTable}>
              <caption className={styles.srOnly}>{labels.groupedOrderQuantitiesInPairsFinalOrderMust}</caption>
              <thead><tr><th scope="col">{labels.modelColor}</th><th scope="col">{labels.systemSize}</th><th scope="col">{labels.base}</th><th scope="col">{labels.suggested}<br />{labels.wordSpares}</th><th scope="col">{labels.recommended}<br />{labels.wordOrder}</th><th scope="col">{labels.finalOrder} <span>{labels.pairsEditable}</span></th></tr></thead>
              <tbody>{plan.rows.map((row, index) => {
                const rowErrors = plan.errors.filter(error => error.rowId === row.key)
                const errorId = `override-error-${index}`
                return <tr key={row.key} className={row.overridden ? styles.adjustedRow : undefined}>
                  <th scope="row"><strong>{row.model || labels.noModelSpecified}</strong><span>{row.color || labels.noColorSpecified}</span></th>
                  <td><span>{text(FOOTWEAR_SYSTEMS.find(system => system.value === row.system)?.label ?? row.system)}</span><strong className={styles.sizeValue}>{row.size}</strong></td>
                  <td>{count(row.quantity)}</td><td>+{count(row.spares)}</td><td>{count(row.suggestedQuantity)}</td>
                  <td><label className={styles.srOnly} htmlFor={`final-order-${index}`}>{labels.finalOrderFor} {row.model || labels.unspecifiedModel}, {row.color || labels.unspecifiedColor}, {text(row.system)} {labels.headerSize} {row.size}</label>
                    <input id={`final-order-${index}`} value={overrides[row.key] ?? ''} placeholder={text(String(row.suggestedQuantity))} inputMode="numeric" onChange={event => onOverride(row.key, event.target.value)} aria-invalid={rowErrors.length > 0 || undefined} aria-describedby={rowErrors.length ? errorId : undefined} />
                    {rowErrors.length > 0 ? <ul id={errorId} className={styles.rowErrors}>{rowErrors.map((error, issueIndex) => <li key={issueIndex}>{text(error.message)}</li>)}</ul> : <span className={styles.overrideState}>{text(row.overridden ? `Adjusted · ${count(row.orderQuantity)} pairs` : `${count(row.orderQuantity)} pairs · recommended`)}</span>}
                  </td>
                </tr>
              })}</tbody>
              <tfoot><tr><th scope="row" colSpan={2}>{labels.totalPairs}</th><td>{text(usable ? count(plan.totals.workers) : '—')}</td><td>{text(usable ? `+${count(plan.rows.reduce((total, row) => total + row.spares, 0))}` : '—')}</td><td>{text(usable ? count(plan.rows.reduce((total, row) => total + row.suggestedQuantity, 0)) : '—')}</td><td>{text(usable ? count(plan.totals.order) : '—')}</td></tr></tfoot>
            </table>
          </div>
          <p className={styles.adjustmentNote}>{text(adjusted > 0 ? `${adjusted} line${adjusted === 1 ? ' has' : 's have'} a manual adjustment. ` : '')}{labels.applyingAnImportedListEditingInputRowsOr}</p>
        </>
      ) : (
        <div className={styles.emptyResult}><PackageCheck size={28} aria-hidden="true" /><p>{labels.yourGroupedOrderWillAppearHere}</p><span>{labels.addValidSizeCountsToSeeBaseDemand}</span></div>
      )}

      <div className={styles.exportRow}>
        <div><p className={styles.eyebrow}>{labels.text03TakeTheNextStep}</p><h3>{labels.useThisExactFinalOrder}</h3><p>{labels.excelAndRfqIncludeTheFinalQuantitiesShown}</p></div>
        <div className={styles.exportActions}>
          <button type="button" className={styles.secondaryButton} onClick={onExport} disabled={!usable || exporting}><Download size={17} aria-hidden="true" /> {text(exporting ? 'Preparing Excel…' : 'Export Excel')}</button>
          <button type="button" className={styles.primaryButton} onClick={onInquiry} disabled={!usable || exporting}>{labels.prepareRfq} <ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
      <p className={styles.fitNote}>{labels.confirmTheSelectedModelSSizeChartWidth}</p>
    </section>
  )
}
