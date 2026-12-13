'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { ArrowUp, ArrowRight, Check, Download, PackageCheck, Undo2 } from 'lucide-react'
import { fillToolMessage } from '@/lib/tool-copy'
import { FOOTWEAR_SYSTEMS, type AllocationPlan } from '@/lib/footwear-size-allocation'
import theme from '../tools-theme.module.css'
import styles from './allocation.module.css'

interface AllocationResultsProps {
  plan: AllocationPlan
  overrides: Record<string, string>
  onOverride: (key: string, value: string) => void
  onExport: () => void
  onInquiry: () => void
  busy: 'template' | 'export' | null
}


export function AllocationResults({ plan, overrides, onOverride, onExport, onInquiry, busy }: AllocationResultsProps) {
  const { labels, text, locale } = useToolCopy()
  const count = (value: number) => value.toLocaleString(locale)
  const usable = plan.valid && plan.rows.length > 0
  const adjusted = plan.rows.filter(row => row.overridden).length
  const percentage = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })

  return (
    <section data-tool-results className={`${theme.results} ${styles.resultPanel}`} id="allocation-results" tabIndex={-1} aria-labelledby="allocation-results-title">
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
          <div className={styles.resultLinks}>
            <a className={styles.textButton} href="#allocation-input"><ArrowUp size={16} aria-hidden="true" />{labels.allocationBack}</a>
            {usable && <a className={styles.textButton} href="#allocation-export">{labels.allocationToActions}<ArrowRight size={16} aria-hidden="true" /></a>}
          </div>
          <p className={styles.resultHelp}>{labels.duplicatesAreCombinedBeforeSparePairsAreRounded}</p>
          <div className={styles.tableScroll} role="region" aria-label={labels.groupedFootwearOrderWithEditableFinalQuantities} tabIndex={0}>
            <table className={styles.resultTable}>
              <caption className={styles.srOnly}>{labels.groupedOrderQuantitiesInPairsFinalOrderMust}</caption>
              <thead><tr><th scope="col">{labels.modelColor}</th><th scope="col">{labels.systemSize}</th><th scope="col">{labels.base}</th><th scope="col">{labels.allocationSuggestedSpares}</th><th scope="col">{labels.allocationRecommendedOrder}</th><th scope="col">{labels.finalOrder} <span>{labels.pairsEditable}</span></th></tr></thead>
              <tbody>{plan.rows.map((row, index) => {
                const rowErrors = plan.errors.filter(error => error.rowId === row.key)
                const errorId = `override-error-${index}`
                const system = text(FOOTWEAR_SYSTEMS.find(system => system.value === row.system)?.label ?? row.system)
                const share = usable ? row.orderQuantity / plan.totals.order : 0
                return <tr key={row.key} className={row.overridden ? styles.adjustedRow : undefined}>
                  <th scope="row"><strong>{row.model || labels.noModelSpecified}</strong><span>{row.color || labels.noColorSpecified}</span></th>
                  <td>
                    <strong className={styles.sizeValue}>{system} {row.size}</strong>
                    {usable && <div className={styles.share}>
                      <span className={styles.track} aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></span>
                      <span className={styles.srOnly}>{labels.allocationShare} </span>{percentage.format(share)}
                    </div>}
                  </td>
                  <td data-label={labels.base}>{count(row.quantity)}</td>
                  <td data-label={labels.allocationSuggestedSpares}>+{count(row.spares)}</td>
                  <td data-label={labels.allocationRecommendedOrder}>{count(row.suggestedQuantity)}</td>
                  <td data-label={labels.finalOrder}>
                    <label className={styles.srOnly} htmlFor={`final-order-${index}`}>{labels.finalOrderFor} {row.model || labels.unspecifiedModel}, {row.color || labels.unspecifiedColor}, {system} {labels.headerSize} {row.size}</label>
                    <div className={styles.finalField}>
                      <input id={`final-order-${index}`} value={overrides[row.key] ?? ''} placeholder={String(row.suggestedQuantity)} inputMode="numeric" onChange={event => onOverride(row.key, event.target.value)} aria-invalid={rowErrors.length > 0 || undefined} aria-describedby={rowErrors.length ? errorId : undefined} />
                      {overrides[row.key] && <button type="button" className={styles.iconButton} aria-label={fillToolMessage(labels.allocationResetFinal, index + 1)} title={fillToolMessage(labels.allocationResetFinal, index + 1)} onClick={() => onOverride(row.key, '')}><Undo2 size={17} aria-hidden="true" /></button>}
                    </div>
                    {rowErrors.length > 0 ? <ul id={errorId} className={styles.rowErrors}>{rowErrors.map((error, issueIndex) => <li key={issueIndex}>{text(error.message)}</li>)}</ul> : <span className={styles.overrideState}>{text(row.overridden ? `Adjusted · ${count(row.orderQuantity)} pairs` : `${count(row.orderQuantity)} pairs · recommended`)}</span>}
                  </td>
                </tr>
              })}</tbody>
              <tfoot><tr><th scope="row" colSpan={2}>{labels.totalPairs}</th><td>{text(usable ? count(plan.totals.workers) : '—')}</td><td>{text(usable ? `+${count(plan.rows.reduce((total, row) => total + row.spares, 0))}` : '—')}</td><td>{text(usable ? count(plan.rows.reduce((total, row) => total + row.suggestedQuantity, 0)) : '—')}</td><td>{text(usable ? count(plan.totals.order) : '—')}</td></tr></tfoot>
            </table>
          </div>
          <p className={styles.adjustmentNote}>{adjusted > 0 && <strong>{labels.allocationEdits} · {adjusted}. </strong>}{labels.applyingAnImportedListEditingInputRowsOr}</p>
        </>
      ) : (
        <div className={styles.emptyResult}><PackageCheck size={28} aria-hidden="true" /><p>{labels.yourGroupedOrderWillAppearHere}</p><span>{labels.addValidSizeCountsToSeeBaseDemand}</span></div>
      )}

      <div className={styles.exportRow} id="allocation-export" tabIndex={-1}>
        <div><p className={styles.eyebrow}>{labels.text03TakeTheNextStep}</p><h3>{labels.useThisExactFinalOrder}</h3><p>{labels.excelAndRfqIncludeTheFinalQuantitiesShown}</p></div>
        <div className={styles.exportActions}>
          <button type="button" className={styles.secondaryButton} onClick={onExport} disabled={!usable || busy !== null}><Download size={17} aria-hidden="true" /> {text(busy === 'export' ? 'Preparing Excel…' : 'Export Excel')}</button>
          <button type="button" className={styles.primaryButton} onClick={onInquiry} disabled={!usable || busy !== null}>{labels.prepareRfq} <ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
      <p className={styles.fitNote}>{labels.confirmTheSelectedModelSSizeChartWidth}</p>
    </section>
  )
}
