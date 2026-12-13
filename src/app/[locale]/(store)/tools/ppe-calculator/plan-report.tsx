import { Pencil } from 'lucide-react'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { useToolCopy } from '@/i18n/use-tool-copy'
import { ASSUMPTIONS_DATE, type calculatePlan } from './calculation'
import styles from './calculator.module.css'

interface ReportProps {
  plan: ReturnType<typeof calculatePlan>
  annual: boolean
  setAnnual: (annual: boolean) => void
  money: (amount: number) => string
  editItem: (key: string) => void
}

function Period({ annual, setAnnual }: Pick<ReportProps, 'annual' | 'setAnnual'>) {
  const { labels } = useToolCopy()
  return (
    <div className={styles.period} role="group" aria-label={labels.plannerHorizon}>
      <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{labels.plannerMonthly}</button>
      <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>{labels.plannerAnnual}</button>
    </div>
  )
}

export function BudgetPreview({ annual, setAnnual, plan, money, editItem }: ReportProps) {
  const { labels, text } = useToolCopy()
  const cost = annual ? 'annualPurchaseCost' : 'monthlyPurchaseCost'
  const drivers = [...plan.rows].sort((a, b) => b[cost] - a[cost]).slice(0, 3)
  const total = annual ? plan.totals.annualPurchase : plan.totals.monthlyPurchase

  return (
    <div data-testid="plan-summary" className={styles.preview}>
      <div className={styles.top}>
        <h2>{labels.plannerOrder}</h2>
        <Period annual={annual} setAnnual={setAnnual} />
      </div>
      <div aria-live="polite" aria-atomic="true" className={styles.amount}>
        <strong>{money(total)}</strong>
        <span>{text(`${plan.rows.length} selected PPE items`)}</span>
      </div>
      <div className={styles.consumption}>
        <p>{labels.monthlyConsumptionBudget}<strong>{money(plan.totals.monthly)}</strong></p>
        <p>{labels.annualConsumptionBudget}<strong>{money(plan.totals.annual)}</strong></p>
      </div>
      <h3>{labels.plannerCostDrivers}</h3>
      {drivers.map(item => (
        <button key={item.key} type="button" onClick={() => editItem(item.key)} className={styles.driver}
          title={labels.plannerEdit.replace('%1', text(item.name))}>
          <span>{text(item.name)}</span><strong>{money(item[cost])}</strong>
          <Pencil aria-label={labels.plannerEdit.replace('%1', text(item.name))} size={14} />
          <span aria-hidden="true" className={styles.track}>
            <span style={{ width: `${total > 0 ? item[cost] / total * 100 : 0}%` }} />
          </span>
        </button>
      ))}
      <p className={styles.note}>{labels.illustrativeNotASupplierQuotation}</p>
    </div>
  )
}

export function PurchasePlan({ annual, setAnnual, plan, money, editItem, priceDate, headcount }: ReportProps & { priceDate: string; headcount: string }) {
  const { labels, text } = useToolCopy()
  const { currency, locale } = useCurrency()
  const qty = (amount: number, unit: string) => `${amount.toLocaleString(locale, { maximumFractionDigits: 3 })} ${unit === 'pairs' ? labels.unitPairs : labels.unitPieces}`
  const estimate = annual ? labels.annualEstimate : labels.monthlyEstimate
  const purchase = annual ? labels.annualPurchase : labels.monthlyPurchase
  return (
    <section className={styles.card}>
      <div className={styles.top}>
        <h2>{labels.consumptionAndWholeUnitPurchasePlan}</h2>
        <Period annual={annual} setAnnual={setAnnual} />
      </div>
      <p>{labels.estimatedConsumptionCanBeFractionalPurchaseQuantitiesRound}</p>
      <div className={styles.totals}>
        <p>{labels.wholeUnitPurchaseBudget} <strong>{money(plan.totals.monthlyPurchase)}</strong> {labels.forOneMonth} <strong>{money(plan.totals.annualPurchase)}</strong> {labels.forOneAnnualOrder}</p>
        <p>{labels.consumptionCostWorkerYear} <strong>{money(plan.totals.annual / Number(headcount))}</strong></p>
      </div>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{labels.ppeItem}</th><th scope="col">{estimate}</th><th scope="col">{purchase}</th>
            <th scope="col">{labels.plannerRate} ({currency})</th><th scope="col">{labels.plannerCost} ({currency})</th>
          </tr>
        </thead>
        <tbody>
          {plan.rows.map(row => (
            <tr key={row.key}>
              <th scope="row">
                <button type="button" onClick={() => editItem(row.key)} aria-label={labels.plannerEdit.replace('%1', text(row.name))}>
                  {text(row.name)}<Pencil size={14} aria-hidden="true" />
                </button>
              </th>
              <td data-caption={estimate}>{qty(annual ? row.annualQty : row.monthlyQty, row.unit)}</td>
              <td data-caption={purchase}>{qty(annual ? row.annualPurchase : row.monthlyPurchase, row.unit)}</td>
              <td data-caption={labels.plannerRate}>{money(annual ? row.annualCost : row.monthlyCost)}</td>
              <td data-caption={labels.plannerCost}>{money(annual ? row.annualPurchaseCost : row.monthlyPurchaseCost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>
        {labels.monthlyEstimateWorkersXBaseMonthlyRateX} {plan.combined.toFixed(3)}{labels.forReusableItemsBaseMonthlyRate1Replacement.replaceAll('USD', currency)} {priceDate}{labels.illustrativeDefaultsReviewed2} {ASSUMPTIONS_DATE}{labels.excludesInitialIssueCurrentStockTaxFreightTraining}
      </p>
    </section>
  )
}
