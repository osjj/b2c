'use client'

import { useMemo, useRef, useState } from 'react'
import { ArrowDown, Check, ChevronDown, Download, HardHat, Minus, Pickaxe, Plus, RotateCcw, SlidersHorizontal, Undo2, Users, Warehouse } from 'lucide-react'
import { useCurrency } from '@/components/currency/CurrencyProvider'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Link } from '@/i18n/navigation'
import { useToolCopy } from '@/i18n/use-tool-copy'
import type { Currency } from '@/lib/currency/config'
import { convertMoneyUnits, formatMoney } from '@/lib/currency/money'
import { ResultInquiryAction } from '../result-inquiry-action'
import { calculatorInquiry } from './inquiry'
import { EXPOSURES, PLANNING_PRESETS, ROLES, SHIFTS, type Exposure, type PlanningPreset, type RoleKey, type Shift } from './data'
import { ASSUMPTIONS_DATE, REUSABLE_KEYS, calculatePlan, defaultAssumptions, exportPlanCsv, selectPresetItems, type Assumptions, type ItemAssumption } from './calculation'
import { BudgetPreview, PurchasePlan } from './plan-report'
import styles from './calculator.module.css'

const CSV_DOWNLOAD_SOURCE = 'tool-ppe-calculator-csv-export'
const presetIcons = { construction: HardHat, mining: Pickaxe, warehouse: Warehouse }

interface PlanInputs {
  role: RoleKey
  shift: Shift
  exposure: Exposure
  headcount: string
  sourceAssumptions: Assumptions
  priceCurrencies: Record<string, Currency>
  priceDate: string
}

function initialInputs(): PlanInputs {
  return {
    role: 'construction', shift: 'single', exposure: 'medium', headcount: '50',
    sourceAssumptions: defaultAssumptions(), priceCurrencies: {}, priceDate: ASSUMPTIONS_DATE,
  }
}

export function PpeCalculator() {
  const { labels, text } = useToolCopy()
  const { locale, currency, settings } = useCurrency()
  const money = (amount: number) => formatMoney(amount, { locale, currency, rate: 1, roundingDecimals: settings.roundingDecimals })
  const [inputs, setInputs] = useState(initialInputs)
  const [previous, setPrevious] = useState<PlanInputs | null>(null)
  const [annual, setAnnual] = useState(false)
  const editor = useRef<HTMLDetailsElement>(null)
  const { role, shift, exposure, headcount, sourceAssumptions, priceCurrencies, priceDate } = inputs
  const assumptions = useMemo(() => Object.fromEntries(Object.entries(sourceAssumptions).map(([key, item]) => {
    const source = priceCurrencies[key] ?? 'USD'
    if (source === currency || !item.price.trim() || !Number.isFinite(Number(item.price))) return [key, item]
    const rate = settings.rates[currency] / settings.rates[source]
    const minor = convertMoneyUnits(item.price, rate, settings.roundingDecimals)
    return [key, { ...item, price: String(Number(minor) / 10 ** settings.roundingDecimals) }]
  })), [sourceAssumptions, priceCurrencies, currency, settings])
  const plan = useMemo(() => calculatePlan(headcount, role, shift, exposure, assumptions), [headcount, role, shift, exposure, assumptions])
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(priceDate)
  const valid = plan.valid && dateValid
  const itemError = !dateValid || Object.keys(plan.errors).some(key => key !== 'headcount')
  const included = plan.applicableItems.filter(item => assumptions[item.key].enabled)
  const allSelected = included.length === plan.applicableItems.length
  const categories = [
    { items: ['disposable-gloves', 'cut-gloves', 'welding-gloves'], path: 'hand-protection', label: labels.handProtection },
    { items: ['safety-glasses', 'welding-helmet-lens'], path: 'eye-protection', label: labels.eyeAndFaceProtection },
    { items: ['hard-hat'], path: 'head-protection', label: labels.headProtection2 },
    { items: ['hi-vis'], path: 'body-protection/hi-vis-workwear', label: labels.highVisibilityClothing },
    { items: ['safety-boots'], path: 'foot-protection/safety-boots', label: labels.safetyBoots },
    { items: ['n95', 'respirator-cartridges'], path: 'respiratory-protection', label: labels.respiratoryProtection },
    { items: ['earplugs', 'earmuffs'], path: 'head-protection/hearing-protection', label: labels.hearingProtection },
    { items: ['coveralls'], path: 'body-protection/disposable-coveralls', label: labels.calculatorCoveralls },
    { items: ['fall-arrest-harness'], path: 'fall-protection/safety-harness', label: labels.calculatorHarnesses },
  ].filter(category => plan.rows.some(row => category.items.includes(row.key)))

  function prepareInquiry() {
    return calculatorInquiry.save({
      role, shift, exposure, headcount: Number(headcount), annual, priceDate,
      currency, roundingDecimals: settings.roundingDecimals,
      items: plan.rows.map(({ key, price, usage, pack }) => ({ key, price, usage, pack })),
    }, locale)
  }

  function change(patch: Partial<PlanInputs>, reversible = false) {
    setPrevious(reversible ? inputs : null)
    setInputs({ ...inputs, ...patch })
  }

  function update(key: string, patch: Partial<ItemAssumption>) {
    change({
      sourceAssumptions: { ...sourceAssumptions, [key]: { ...sourceAssumptions[key], ...patch } },
      priceCurrencies: patch.price === undefined ? priceCurrencies : { ...priceCurrencies, [key]: currency },
    })
  }

  function toggleAll() {
    const next = { ...sourceAssumptions }
    for (const { key } of plan.applicableItems) next[key] = { ...next[key], enabled: !allSelected }
    change({ sourceAssumptions: next }, true)
  }

  function loadPreset(preset: PlanningPreset) {
    change({
      role: preset.role, headcount: String(preset.workers), shift: preset.shift, exposure: preset.exposure,
      sourceAssumptions: selectPresetItems(sourceAssumptions, preset.items),
    }, true)
  }

  function editItem(key: string) {
    if (!editor.current) return
    editor.current.open = true
    const field = document.getElementById(`${key}-price`)
    field?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center' })
  }

  function exportCsv() {
    const csv = exportPlanCsv(headcount, role, shift, exposure, assumptions, priceDate, locale, currency)
    if (!csv) return
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `ppe-plan-${role}-${headcount}-workers.csv`
    anchor.dataset.downloadSource = CSV_DOWNLOAD_SOURCE
    anchor.dataset.downloadAsset = 'ppe-plan-csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const error = (id: string) => plan.errors[id] ? <p id={`${id}-error`} className={styles.error} role="alert">{text(plan.errors[id]).replaceAll('USD', currency)}</p> : null
  const report = { annual, setAnnual, plan, money, editItem }
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={styles.calculator}>
      <div className={styles.overview}>
        <section data-tool-panel className={styles.card}>
          <div className={styles.top}>
            <h2><Users size={22} aria-hidden="true" />{labels.yourWorkforce}</h2>
            <div className={styles.actions}>
              {previous && <button type="button" onClick={() => change(previous)}><Undo2 size={16} aria-hidden="true" />{labels.plannerUndo}</button>}
              <button type="button" onClick={() => { change(initialInputs(), true); setExpanded(false); setAnnual(false) }}>
                <RotateCcw size={15} aria-hidden="true" />{labels.reset}
              </button>
            </div>
          </div>
          <fieldset>
            <legend>{labels.startWithAPlanningExample}</legend>
            <div className={styles.presets}>
              {PLANNING_PRESETS.map(preset => {
                const Icon = presetIcons[preset.role]
                const active = role === preset.role && Number(headcount) === preset.workers && shift === preset.shift &&
                  exposure === preset.exposure && included.length === preset.items.length && preset.items.every(key => assumptions[key].enabled)
                return (
                  <button type="button" key={preset.role} aria-pressed={active} onClick={() => !active && loadPreset(preset)}>
                    <Icon size={23} aria-hidden="true" />
                    {active && <Check size={18} className={styles.checked} aria-hidden="true" />}
                    <strong>{text(preset.label)}</strong>
                    <span>{preset.workers} {labels.workers.toLocaleLowerCase(locale)}</span>
                  </button>
                )
              })}
            </div>
          </fieldset>
          <div className={styles.fields}>
            <div>
              <div className={styles.headcountLabel}>
                <Label htmlFor="headcount">{labels.numberOfWorkers}</Label>
                <a className={styles.jump} href="#purchase-budget">
                  {labels.plannerViewBudget}<ArrowDown size={15} aria-hidden="true" />
                </a>
              </div>
              <div className={styles.stepper}>
                <button type="button" disabled={!!plan.errors.headcount || Number(headcount) <= 1} aria-label={labels.plannerRemoveWorker}
                  onClick={() => change({ headcount: String(Number(headcount) - 1) })}><Minus size={18} /></button>
                <Input id="headcount" type="number" min={1} step={1} inputMode="numeric" value={headcount}
                  onChange={e => change({ headcount: e.target.value })} aria-invalid={!!plan.errors.headcount}
                  aria-describedby={plan.errors.headcount ? 'headcount-error' : undefined} />
                <button type="button" disabled={Number(headcount) >= Number.MAX_SAFE_INTEGER} aria-label={labels.plannerAddWorker}
                  onClick={() => change({ headcount: plan.errors.headcount ? '1' : String(Number(headcount) + 1) })}><Plus size={18} /></button>
              </div>
              {error('headcount')}
            </div>
            <div>
              <Label htmlFor="role">{labels.industryRole}</Label>
              <Select value={role} onValueChange={v => change({ role: v as RoleKey })}>
                <SelectTrigger id="role"><SelectValue /></SelectTrigger>
                <SelectContent>{ROLES.map(r => <SelectItem key={r.key} value={r.key}>{text(r.label)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="shift">{labels.shiftPattern}</Label>
              <Select value={shift} onValueChange={v => change({ shift: v as Shift })}>
                <SelectTrigger id="shift"><SelectValue /></SelectTrigger>
                <SelectContent>{SHIFTS.map(s => <SelectItem key={s.key} value={s.key}>{text(s.label)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="exposure">{labels.exposureLevel}</Label>
              <Select value={exposure} onValueChange={v => change({ exposure: v as Exposure })}>
                <SelectTrigger id="exposure"><SelectValue /></SelectTrigger>
                <SelectContent>{EXPOSURES.map(e => <SelectItem key={e.key} value={e.key}>{text(e.label)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <p className={styles.note}>
            {labels.illustrativeFactorsRole} {plan.roleMeta.multiplier} {labels.xShift} {plan.shiftMeta.multiplier} {labels.xExposure} {plan.exposureMeta.multiplier} = <strong>{plan.combined.toFixed(3)}</strong>{labels.theseArePlanningAssumptionsNotMeasuredIndustryBenchmarks}
          </p>
        </section>

        <section data-tool-results id="purchase-budget" tabIndex={-1} className={styles.budget}>
          {valid ? <BudgetPreview {...report} /> : (
            <div className={styles.invalid} role="status">
              {labels.correctTheHighlightedInputsToViewOrExport}
              {error('items')}
            </div>
          )}
          <ResultInquiryAction tool="ppe-calculator" valid={valid} prepare={prepareInquiry} className={styles.primary} />
          <button type="button" className={styles.secondary} disabled={!valid} data-download-asset="ppe-plan-csv"
            data-download-source={CSV_DOWNLOAD_SOURCE} onClick={exportCsv}>
            <Download size={18} aria-hidden="true" />{labels.exportCsv}
          </button>
        </section>
      </div>

      <details ref={editor} className={styles.editor} open={expanded || itemError} onToggle={e => setExpanded(e.currentTarget.open)}>
        <summary>
          <SlidersHorizontal size={20} aria-hidden="true" />
          <strong>{labels.reviewPricesUsageAndPackSizes}</strong>
          <span>{included.length}/{plan.applicableItems.length} {labels.plannerSelected.toLocaleLowerCase(locale)}</span>
          <ChevronDown size={21} aria-hidden="true" />
        </summary>
        <p>{labels.selectTheItemsNeededForYourAssessedTasks.replaceAll('USD', currency)}</p>
        <div className={styles.top}>
          <div>
            <Label htmlFor="price-date">{labels.yourPriceReferenceDateUsd.replaceAll('USD', currency)}</Label>
            <Input id="price-date" type="date" value={priceDate} onChange={e => change({ priceDate: e.target.value })}
              aria-invalid={!dateValid} aria-describedby={!dateValid ? 'price-date-error' : undefined} />
            {!dateValid && <p id="price-date-error" role="alert" className={styles.error}>{labels.enterTheDateForYourPriceAssumptions}</p>}
          </div>
          <button type="button" className={styles.secondary} onClick={toggleAll}>{allSelected ? labels.plannerDeselect : labels.plannerSelectAll}</button>
        </div>
        {plan.applicableItems.map(item => {
          const a = assumptions[item.key]
          const reusable = REUSABLE_KEYS.has(item.key)
          return (
            <fieldset key={item.key} className={styles.item}>
              <legend className="sr-only">{text(item.name)}</legend>
              <div>
                <label>
                  <input type="checkbox" checked={a.enabled} onChange={e => update(item.key, { enabled: e.target.checked })} />
                  {text(item.name)}
                </label>
                {a.enabled && <p>{text(item.description)}</p>}
              </div>
              {a.enabled && (['price', 'usage', 'pack'] as const).map(field => {
                const id = `${item.key}-${field}`
                const unit = item.unit === 'pairs' ? labels.unitPairs : labels.unitPieces
                const caption = {
                  price: labels.usdPerValue.replace('USD', currency).replace('%1', item.unit === 'pairs' ? labels.unitPair : labels.unitPiece),
                  usage: reusable ? labels.baseReplacementCycleMonths : labels.baseValueWorkerMonth.replace('%1', unit),
                  pack: labels.packSizeValue.replace('%1', unit),
                }[field]
                return (
                  <div key={id}>
                    <Label htmlFor={id}>{caption}</Label>
                    <Input id={id} type="number" min={field === 'pack' ? 1 : 0} step={field === 'pack' ? 1 : 'any'}
                      inputMode={field === 'pack' ? 'numeric' : 'decimal'} value={a[field]}
                      onChange={e => update(item.key, { [field]: e.target.value })}
                      aria-invalid={!!plan.errors[id]} aria-describedby={plan.errors[id] ? `${id}-error` : undefined} />
                    {error(id)}
                  </div>
                )
              })}
            </fieldset>
          )
        })}
      </details>

      {valid && <>
        <PurchasePlan {...report} priceDate={priceDate} headcount={headcount} />
        <div className={styles.next} data-tool-results>
          <p>{labels.reviewTheInputsAboveOrExportThemWith}</p>
          <Link href="/products" className={styles.secondary}>{labels.browsePpeProducts}</Link>
          <button type="submit" form="ppe-calculator-inquiry" data-source="tool-ppe-calculator" className={styles.primary}>{labels.calculatorInquiryAction}</button>
          {categories.length > 0 && (
            <nav aria-label={labels.calculatorCategories} className={styles.categories}>
              {categories.map(({ path, label }) => (
                <Link key={path} href={`/categories/${path}`} data-source="tool-ppe-calculator" prefetch={false}>{label}</Link>
              ))}
            </nav>
          )}
        </div>
      </>}
    </div>
  )
}
