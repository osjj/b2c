'use client'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import type { Currency } from '@/lib/currency/config'
import { convertMoneyUnits, formatMoney } from '@/lib/currency/money'
import { useToolCopy } from '@/i18n/use-tool-copy'

import theme from '../tools-theme.module.css'

import { useMemo, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { Calculator, Download, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EXPOSURES, PLANNING_PRESETS, ROLES, SHIFTS, type Exposure, type PlanningPreset, type RoleKey, type Shift } from './data'
import { ASSUMPTIONS_DATE, REUSABLE_KEYS, calculatePlan, defaultAssumptions, exportPlanCsv, selectPresetItems, type ItemAssumption } from './calculation'

const CSV_DOWNLOAD_SOURCE = 'tool-ppe-calculator-csv-export'

export function PpeCalculator() {
  const { labels, text } = useToolCopy()
  const { locale, currency, settings } = useCurrency()
  const money = (amount: number) => formatMoney(amount, { locale, currency, rate: 1, roundingDecimals: settings.roundingDecimals })
  const qty = (amount: number, unit: string) => `${amount.toLocaleString(locale, { maximumFractionDigits: 3 })} ${text(unit)}`
  const [role, setRole] = useState<RoleKey>('construction')
  const [shift, setShift] = useState<Shift>('single')
  const [exposure, setExposure] = useState<Exposure>('medium')
  const [headcount, setHeadcount] = useState('50')
  const [sourceAssumptions, setAssumptions] = useState(defaultAssumptions)
  const [priceCurrencies, setPriceCurrencies] = useState<Record<string, Currency>>({})
  const assumptions = useMemo(() => Object.fromEntries(Object.entries(sourceAssumptions).map(([key, item]) => {
    const source = priceCurrencies[key] ?? 'USD'
    if (source === currency || !item.price.trim() || !Number.isFinite(Number(item.price))) return [key, item]
    const rate = settings.rates[currency] / settings.rates[source]
    const minor = convertMoneyUnits(item.price, rate, settings.roundingDecimals)
    return [key, { ...item, price: String(Number(minor) / 10 ** settings.roundingDecimals) }]
  })), [sourceAssumptions, priceCurrencies, currency, settings])
  const [priceDate, setPriceDate] = useState(ASSUMPTIONS_DATE)
  const [assumptionsOpen, setAssumptionsOpen] = useState(false)
  const [presetNotice, setPresetNotice] = useState('')
  const plan = useMemo(() => calculatePlan(headcount, role, shift, exposure, assumptions), [headcount, role, shift, exposure, assumptions])
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(priceDate)
  const valid = plan.valid && dateValid
  const update = (key: string, change: Partial<ItemAssumption>) => {
    if (change.price !== undefined) setPriceCurrencies(previous => ({ ...previous, [key]: currency }))
    setAssumptions(previous => ({ ...previous, [key]: { ...previous[key], ...change } }))
  }
  const loadPreset = (preset: PlanningPreset) => {
    setRole(preset.role)
    setHeadcount(String(preset.workers))
    setShift(preset.shift)
    setExposure(preset.exposure)
    setAssumptions(previous => selectPresetItems(previous, preset.items))
    setPresetNotice(`${preset.label} example loaded for ${preset.workers} workers and ${preset.items.length} items.`)
  }
  const reset = () => {
    setPresetNotice('')
    setRole('construction'); setShift('single'); setExposure('medium'); setHeadcount('50')
    setPriceCurrencies({}); setAssumptions(defaultAssumptions()); setPriceDate(ASSUMPTIONS_DATE); setAssumptionsOpen(false)
  }
  const exportCsv = () => {
    const csv = exportPlanCsv(headcount, role, shift, exposure, assumptions, priceDate, locale, currency)
    if (!csv) return
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const anchor = document.createElement('a')
    anchor.href = url; anchor.download = `ppe-plan-${role}-${headcount}-workers.csv`
    anchor.dataset.downloadSource = CSV_DOWNLOAD_SOURCE; anchor.dataset.downloadAsset = 'ppe-plan-csv'
    anchor.click(); URL.revokeObjectURL(url)
  }
  const error = (id: string) => plan.errors[id] ? <p id={`${id}-error`} className="mt-1 text-xs text-red-700" role="alert">{text(plan.errors[id]).replaceAll('USD', currency)}</p> : null

  return <div className="space-y-6">
    <div data-tool-panel className={[theme.panel, "p-4 sm:p-7"].join(" ")}>
      <h2 className="mb-5 flex items-center gap-3 text-2xl font-extrabold"><Calculator className="h-6 w-6 text-primary" />{labels.yourWorkforce}</h2>
      <fieldset className="mb-6 min-w-0">
        <legend className="font-semibold">{labels.startWithAPlanningExample}</legend>
        <p className="mt-1 text-sm text-muted-foreground">{labels.loadASampleCrewAndItemListEdit}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {PLANNING_PRESETS.map(preset => (
            <button key={preset.role} type="button" onClick={() => loadPreset(preset)}
              className="min-w-0 border border-border bg-background px-3 py-2 text-start hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
              <span className="block font-semibold">{text(preset.label)}</span>
              <span className="block text-xs text-muted-foreground">{preset.workers} {labels.workers2} {text(preset.shift)} {labels.shift2} {text(preset.exposure)} {labels.wordExposure}</span>
            </button>
          ))}
        </div>
        <span className="sr-only" role="status">{text(presetNotice)}</span>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2"><Label htmlFor="headcount">{labels.numberOfWorkers}</Label><Input id="headcount" type="number" min={1} step={1} value={headcount} onChange={e => setHeadcount(e.target.value)} aria-invalid={!!plan.errors.headcount} aria-describedby={plan.errors.headcount ? 'headcount-error' : undefined} />{error('headcount')}</div>
        <div className="space-y-2"><Label htmlFor="role">{labels.industryRole}</Label><Select value={role} onValueChange={v => setRole(v as RoleKey)}><SelectTrigger id="role"><SelectValue /></SelectTrigger><SelectContent>{ROLES.map(r => <SelectItem key={r.key} value={r.key}>{text(r.label)}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="shift">{labels.shiftPattern}</Label><Select value={shift} onValueChange={v => setShift(v as Shift)}><SelectTrigger id="shift"><SelectValue /></SelectTrigger><SelectContent>{SHIFTS.map(s => <SelectItem key={s.key} value={s.key}>{text(s.label)}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="exposure">{labels.exposureLevel}</Label><Select value={exposure} onValueChange={v => setExposure(v as Exposure)}><SelectTrigger id="exposure"><SelectValue /></SelectTrigger><SelectContent>{EXPOSURES.map(e => <SelectItem key={e.key} value={e.key}>{text(e.label)}</SelectItem>)}</SelectContent></Select></div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{labels.illustrativeFactorsRole} {plan.roleMeta.multiplier} {labels.xShift} {plan.shiftMeta.multiplier} {labels.xExposure} {plan.exposureMeta.multiplier} = {plan.combined.toFixed(3)}{labels.theseArePlanningAssumptionsNotMeasuredIndustryBenchmarks}</p>
      <details className="mt-6 border border-border bg-muted/25 p-4" open={assumptionsOpen || !dateValid || Object.keys(plan.errors).some(key => key !== 'headcount')} onToggle={e => setAssumptionsOpen(e.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer font-semibold marker:text-primary">{labels.reviewPricesUsageAndPackSizes}</summary>
        <p className="mb-4 text-sm text-muted-foreground">{labels.selectTheItemsNeededForYourAssessedTasks.replaceAll('USD', currency)}</p>
        <div className="mb-4 max-w-xs space-y-2"><Label htmlFor="price-date">{labels.yourPriceReferenceDateUsd.replaceAll('USD', currency)}</Label><Input id="price-date" type="date" value={priceDate} onChange={e => setPriceDate(e.target.value)} aria-invalid={!dateValid} aria-describedby={!dateValid ? 'price-date-error' : undefined} />{!dateValid && <p id="price-date-error" role="alert" className="text-xs text-red-700">{labels.enterTheDateForYourPriceAssumptions}</p>}</div>
        <div className="space-y-3">{plan.applicableItems.map(item => {
          const a = assumptions[item.key]
          const reusable = REUSABLE_KEYS.has(item.key)
          return <div key={item.key} className="rounded-none bg-muted/30 p-4">
            <label className="flex min-h-11 items-center gap-3 font-medium"><input className="h-5 w-5 accent-primary" type="checkbox" checked={a.enabled} onChange={e => update(item.key, { enabled: e.target.checked })} />{text(item.name)}</label>
            <p className="mb-3 text-xs text-muted-foreground">{text(item.description)}</p>
            <div className="grid gap-3 sm:grid-cols-3">{(['price', 'usage', 'pack'] as const).map(field => {
              const id = `${item.key}-${field}`
              return <div key={field} className="space-y-1"><Label htmlFor={id}>{text(field === 'price' ? `USD per ${item.unit === 'pairs' ? 'pair' : 'piece'}` : field === 'pack' ? `Pack size (${item.unit})` : reusable ? 'Base replacement cycle (months)' : `Base ${item.unit} / worker / month`).replaceAll('USD', currency)}</Label><Input id={id} type="number" min={field === 'pack' ? 1 : 0} step={field === 'pack' ? 1 : 'any'} disabled={!a.enabled} value={a[field]} onChange={e => update(item.key, { [field]: e.target.value })} aria-invalid={!!plan.errors[id]} aria-describedby={plan.errors[id] ? `${id}-error` : undefined} />{error(id)}</div>
            })}</div>
          </div>
        })}</div>
      </details>
      <div className="mt-5 flex flex-wrap gap-3"><Button disabled={!valid} data-download-asset="ppe-plan-csv" data-download-source={CSV_DOWNLOAD_SOURCE} onClick={exportCsv} variant="outline"><Download className="mr-2 h-4 w-4" />{labels.exportCsv}</Button><Button onClick={reset} variant="ghost"><RotateCcw className="mr-2 h-4 w-4" />{labels.reset}</Button></div>
    </div>
    {!valid ? <div role="status" className="rounded-none border border-red-300 bg-red-50 p-5 text-sm text-red-800">{labels.correctTheHighlightedInputsToViewOrExport}{error('items')}</div> : <>
      <div className={[theme.summary, "grid grid-cols-2 gap-3 sm:grid-cols-3"].join(" ")} data-tool-results data-testid="plan-summary">
        {[['Monthly consumption budget', plan.totals.monthly, `for ${headcount} workers`], ['Annual consumption budget', plan.totals.annual, `${plan.rows.length} selected PPE items`], ['Consumption cost / worker / year', plan.totals.annual / Number(headcount), 'Equipment only; excludes training and administration']].map(([title, value, note]) => <div key={title} className="min-w-0 last:col-span-2 sm:last:col-span-1"><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{text(title)}</p><p className="my-2 break-words text-xl font-extrabold tabular-nums text-primary sm:text-3xl">{money(Number(value))}</p><p className="text-xs text-muted-foreground">{text(note)}</p></div>)}
      </div>
      <div className="border bg-background p-5 text-sm">
        <h2 className="font-semibold">{labels.consumptionAndWholeUnitPurchasePlan}</h2>
        <p className="mt-2 text-muted-foreground">{labels.estimatedConsumptionCanBeFractionalPurchaseQuantitiesRound}</p>
        <p className="mt-3">{labels.wholeUnitPurchaseBudget} {money(plan.totals.monthlyPurchase)} {labels.forOneMonth} {money(plan.totals.annualPurchase)} {labels.forOneAnnualOrder}</p>
        <p className="mt-3 text-xs text-muted-foreground">{labels.monthlyEstimateWorkersXBaseMonthlyRateX} {plan.combined.toFixed(3)}{labels.forReusableItemsBaseMonthlyRate1Replacement.replaceAll('USD', currency)} {text(priceDate)}{labels.illustrativeDefaultsReviewed2} {text(ASSUMPTIONS_DATE)}{labels.excludesInitialIssueCurrentStockTaxFreightTraining}</p>
      </div>
      <div className="overflow-hidden border bg-background"><Table><TableHeader><TableRow><TableHead>{labels.ppeItem}</TableHead><TableHead>{labels.monthlyEstimate}</TableHead><TableHead>{labels.monthlyPurchase}</TableHead><TableHead>{labels.annualEstimate}</TableHead><TableHead>{labels.annualPurchase}</TableHead><TableHead>{labels.annualConsumptionCostUsd2.replaceAll('USD', currency)}</TableHead></TableRow></TableHeader><TableBody>{plan.rows.map(row => <TableRow key={row.key}><TableCell className="min-w-48 font-medium">{text(row.name)}</TableCell><TableCell>{qty(row.monthlyQty, row.unit)}</TableCell><TableCell className="font-semibold">{qty(row.monthlyPurchase, row.unit)}</TableCell><TableCell>{qty(row.annualQty, row.unit)}</TableCell><TableCell className="font-semibold">{qty(row.annualPurchase, row.unit)}</TableCell><TableCell>{money(row.annualCost)}</TableCell></TableRow>)}</TableBody></Table></div>
      <div className="rounded-none border bg-primary/5 p-5 text-sm"><p>{labels.reviewTheInputsAboveOrExportThemWith}</p><div className="mt-4 flex flex-wrap gap-3"><Link href="/products" className="inline-flex min-h-11 items-center rounded-none border bg-background px-5 font-semibold">{labels.browsePpeProducts}</Link><Link href="/quote" data-source="tool-ppe-calculator" className="inline-flex min-h-11 items-center rounded-none bg-primary px-5 font-semibold text-primary-foreground">{labels.requestASupplierQuote}</Link></div></div>
    </>}
  </div>
}
