'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { AlertCircle, ArrowDown, ListPlus, RotateCcw, ShieldCheck, Undo2 } from 'lucide-react'
import { calculateAllocation, MAX_INPUT_ROWS, type AllocationInputRow } from '@/lib/footwear-size-allocation'
import { buildAllocationTemplate, buildAllocationWorkbook } from '@/lib/footwear-size-allocation-files'
import { saveFootwearInquiry } from '@/lib/footwear-size-inquiry'
import theme from '../tools-theme.module.css'
import styles from './allocation.module.css'
import { AllocationInputTable } from './allocation-input-table'
import { AllocationImport } from './allocation-import'
import { AllocationResults } from './allocation-results'

function downloadWorkbook(bytes: Uint8Array, name: string) {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

interface ListSnapshot {
  rows: AllocationInputRow[]
  sparePercent: string
  overrides: Record<string, string>
}

const firstRow: AllocationInputRow = { id: 'first', model: '', color: '', system: 'eu', size: '', quantity: '' }

export function AllocationWorkbench() {
  const { labels, text, locale } = useToolCopy()
  const router = useRouter()
  const [rows, setRows] = useState<AllocationInputRow[]>([firstRow])
  const [sparePercent, setSparePercent] = useState('0')
  const [overrides, setOverrides] = useState<Record<string, string>>({})
  const [previousList, setPreviousList] = useState<ListSnapshot | null>(null)
  const [importVersion, setImportVersion] = useState(0)
  const [busy, setBusy] = useState<'export' | 'template' | null>(null)
  const [actionError, setActionError] = useState('')
  const [status, setStatus] = useState('')
  const [exportReady, setExportReady] = useState(false)
  const nextRowId = useRef(0)
  const planRevision = useRef(0)
  const plan = useMemo(() => calculateAllocation(rows, sparePercent, overrides), [rows, sparePercent, overrides])
  const hasRows = rows.length > 1 || Boolean(rows[0].model || rows[0].color || rows[0].quantity || rows[0].size || rows[0].system !== 'eu')

  function clearActionFeedback() {
    setActionError('')
    setStatus('')
    setExportReady(false)
  }

  function clearAdjustments(rememberList = false) {
    planRevision.current += 1
    setPreviousList(rememberList && (hasRows || sparePercent !== '0') ? { rows, sparePercent, overrides } : null)
    setOverrides({})
    clearActionFeedback()
  }

  function restoreList() {
    if (!previousList) return
    planRevision.current += 1
    setRows(previousList.rows)
    setSparePercent(previousList.sparePercent)
    setOverrides(previousList.overrides)
    setPreviousList(null)
    setActionError('')
    setExportReady(false)
    setStatus(labels.allocationRestored)
  }

  function newRow(values: Partial<Omit<AllocationInputRow, 'id'>> = {}): AllocationInputRow {
    nextRowId.current += 1
    return { id: `allocation-${nextRowId.current}`, model: values.model ?? '', color: values.color ?? '', system: values.system ?? 'eu', size: values.size ?? '', quantity: values.quantity ?? '' }
  }

  function addRow(repeatProduct: boolean) {
    if (rows.length >= MAX_INPUT_ROWS) return
    const { model, color, system } = rows[rows.length - 1]
    clearAdjustments()
    const row = newRow(repeatProduct ? { model, color, system } : {})
    setRows(previous => [...previous, row])
    requestAnimationFrame(() => document.getElementById(`${row.id}-${repeatProduct ? 'size' : 'model'}`)?.focus())
  }

  function updatePercent(value: string) {
    if (value === sparePercent) return
    clearAdjustments()
    setSparePercent(value)
  }

  function editRow(id: string, patch: Partial<Pick<AllocationInputRow, 'model' | 'color' | 'system' | 'size' | 'quantity'>>) {
    clearAdjustments()
    setRows(previous => previous.map(row => row.id === id ? { ...row, ...patch } : row))
  }

  function loadExample() {
    clearAdjustments(true)
    setRows([
      newRow({ model: labels.exampleBoot, color: labels.black, size: '42', quantity: '10' }),
      newRow({ model: labels.exampleBoot, color: labels.black, size: '42', quantity: '5' }),
      newRow({ model: labels.exampleBoot, color: labels.black, size: '43', quantity: '8' }),
    ])
    setSparePercent('10')
    setStatus('Example loaded: the two EU 42 rows combine into 15 base pairs, plus 2 suggested spare pairs.')
  }

  function reset() {
    clearAdjustments(true)
    setRows([firstRow])
    setSparePercent('0')
    setImportVersion(value => value + 1)
    setStatus('Size list cleared. Start a new plan below.')
  }

  async function exportPlan() {
    if (!plan.valid || plan.rows.length === 0 || busy) return
    setBusy('export')
    clearActionFeedback()
    const exportRevision = planRevision.current
    try {
      const workbook = await buildAllocationWorkbook(plan, locale)
      if (!workbook) throw new Error('This order could not be exported. Review your size counts and final quantities, then try again.')
      if (exportRevision !== planRevision.current) throw new Error('Your plan changed while Excel was being prepared. Export again to use the latest final quantities.')
      downloadWorkbook(workbook, 'footwear-size-allocation.xlsx')
      setExportReady(true)
    } catch (error) {
      setActionError(errorMessage(error, 'Excel export failed. Your plan is unchanged; please try again.'))
    } finally {
      setBusy(null)
    }
  }

  async function downloadTemplate() {
    if (busy) return
    setBusy('template')
    setActionError('')
    try {
      downloadWorkbook(await buildAllocationTemplate(locale), 'footwear-size-allocation-template.xlsx')
      setStatus('Template download prepared. Replace the sample rows with your own size counts before importing.')
    } catch (error) {
      setActionError(errorMessage(error, 'The template could not be downloaded. Please try again, or paste size and quantity columns.'))
    } finally {
      setBusy(null)
    }
  }

  function prepareInquiry() {
    if (!plan.valid || plan.rows.length === 0 || busy) return
    setActionError('')
    try {
      router.push(saveFootwearInquiry(plan, locale))
    } catch (error) {
      setActionError(errorMessage(error, 'The RFQ could not be prepared in this browser. Export Excel and attach the plan to a normal quote request.'))
    }
  }

  const percentText = sparePercent.trim()
  const invalidSparePercent = !/^\d+(?:\.\d{1,2})?$/.test(percentText) || Number(percentText) > 100
  const showErrors = plan.errors.length > 0 && (hasRows || invalidSparePercent)

  return (
    <div className={styles.workbench}>
      <section data-tool-panel className={`${theme.panel} ${styles.inputPanel}`} id="allocation-input" tabIndex={-1} aria-labelledby="allocation-input-title">
        <div className={styles.panelHeading}>
          <div className={styles.headingGroup}><span className={styles.step}>01</span><div><p className={styles.eyebrow}>{labels.enterYourDemand}</p><h2 id="allocation-input-title">{labels.buildYourSizeList}</h2></div></div>
          <div className={styles.headerActions}>
            <button type="button" className={styles.secondaryButton} onClick={loadExample}><ListPlus size={17} aria-hidden="true" /> {labels.loadExample}</button>
            <button type="button" className={styles.textButton} onClick={reset}><RotateCcw size={14} aria-hidden="true" /> {labels.reset}</button>
          </div>
        </div>
        <p className={styles.panelDescription}>{labels.allocationEntryHint}</p>
        <AllocationImport key={importVersion} existingRows={hasRows ? rows.length : 0} onSourceChange={clearActionFeedback} onDownloadTemplate={downloadTemplate} busy={busy} onApply={importedRows => {
          clearAdjustments(true)
          setRows(importedRows.map(row => newRow(row)))
          setStatus(`${importedRows.length} imported rows applied. Review your size list and order below.`)
        }} />

        {(previousList || status || (rows.length > 4 && plan.valid)) && (
          <div className={styles.feedback}>
            <p role="status">{text(status)}</p>
            {previousList && <button type="button" className={styles.textButton} onClick={restoreList}><Undo2 size={16} aria-hidden="true" />{labels.allocationUndo}</button>}
            {plan.valid && <a href="#allocation-results" className={styles.textButton}>{labels.finalOrder} · {plan.totals.order.toLocaleString(locale)} {labels.pairs}<ArrowDown size={16} aria-hidden="true" /></a>}
          </div>
        )}
        <AllocationInputTable rows={rows} errors={plan.errors} onEdit={editRow} onAdd={addRow} onRemove={id => {
          clearAdjustments(true)
          setRows(previous => previous.length === 1 ? [firstRow] : previous.filter(row => row.id !== id))
          setStatus(labels.allocationRemoved)
        }} />

        <div className={styles.spareRow}>
          <div><label htmlFor="spare-percent">{labels.sparePairsAllowance}</label><p>{labels.appliedToEachGroupedSizeThenRoundedUp}</p></div>
          <div className={styles.percentControls}>
            <div role="group" aria-label={labels.allocationPicker} className={styles.percentOptions}>
              {['0', '5', '10'].map(preset => (
                <button type="button" key={preset} aria-pressed={!invalidSparePercent && Number(sparePercent) === Number(preset)} onClick={() => updatePercent(preset)}>{preset}%</button>
              ))}
            </div>
            <div className={styles.percentField}><input id="spare-percent" value={sparePercent} inputMode="decimal" aria-describedby={invalidSparePercent ? 'spare-help allocation-errors' : 'spare-help'} aria-invalid={invalidSparePercent || undefined} onChange={event => updatePercent(event.target.value.replace(',', '.'))} /><span aria-hidden="true">%</span></div>
          </div>
          {plan.valid && <a href="#allocation-results" className={styles.primaryButton}>{labels.allocationQuickReview} · {plan.totals.order.toLocaleString(locale)} <ArrowDown size={17} aria-hidden="true" /></a>}
          <p id="spare-help" className={styles.help}>{labels.text0100UpTo2DecimalPlaces}</p>
        </div>

        {showErrors && <div id="allocation-errors" className={styles.errorBox} role="alert"><div className={styles.errorTitle}><AlertCircle size={17} aria-hidden="true" /><strong>{labels.reviewTheseEntriesToUseYourOrderPlan}</strong></div><ul>{plan.errors.map((error, index) => {
          const rowIndex = rows.findIndex(row => row.id === error.rowId)
          return <li key={index}>{text(rowIndex >= 0 ? `Input row ${rowIndex + 1}: ` : '')}{text(error.message)}</li>
        })}</ul></div>}
      </section>

      <AllocationResults plan={plan} overrides={overrides} busy={busy} onOverride={(key, value) => {
        planRevision.current += 1
        setPreviousList(null)
        setOverrides(previous => ({ ...previous, [key]: value }))
        clearActionFeedback()
      }} onExport={exportPlan} onInquiry={prepareInquiry} />

      {actionError && <div className={styles.errorBox} role="alert"><strong>{text(actionError)}</strong><p>{labels.yourSizeListIsRetainedYouCanContinue}</p></div>}
      {exportReady && <div className={styles.feedback}><p role="status">{labels.excelDownloadPreparedWithYourFinalOrderQuantities}</p></div>}
      <div className={styles.privacyNote}><ShieldCheck size={17} aria-hidden="true" /><p>{labels.filesAreProcessedLocallyInYourBrowserOnly}</p></div>
    </div>
  )
}
