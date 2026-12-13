'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { useRef, useState, type ChangeEvent } from 'react'
import { ChevronDown, Download, FileSpreadsheet, Upload } from 'lucide-react'
import { calculateAllocation, FOOTWEAR_SYSTEMS, MAX_INPUT_ROWS, type AllocationInputRow } from '@/lib/footwear-size-allocation'
import { parseAllocationText, readAllocationFile, type AllocationImportResult, type ImportDefaults } from '@/lib/footwear-size-allocation-files'
import { SystemSelect } from './allocation-input-table'
import styles from './allocation.module.css'

interface AllocationImportProps {
  existingRows: number
  onApply: (rows: AllocationInputRow[]) => void
  onSourceChange: () => void
  onDownloadTemplate: () => void
  busy: 'template' | 'export' | null
}

interface ImportPreview {
  name: string
  result: AllocationImportResult
}

export function AllocationImport({ existingRows, onApply, onSourceChange, onDownloadTemplate, busy }: AllocationImportProps) {
  const { labels, text: translate } = useToolCopy()
  const [defaults, setDefaults] = useState<ImportDefaults>({ model: '', color: '', system: 'eu' })
  const [text, setText] = useState('')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [reading, setReading] = useState(false)
  const revision = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)

  function invalidatePreview() {
    revision.current += 1
    setPreview(null)
    onSourceChange()
  }

  function updateDefaults(patch: Partial<ImportDefaults>) {
    invalidatePreview()
    setDefaults(previous => ({ ...previous, ...patch }))
  }

  function previewText() {
    invalidatePreview()
    try {
      setPreview({ name: 'Pasted size counts', result: parseAllocationText(text, defaults) })
    } catch {
      setPreview({ name: 'Pasted size counts', result: { rows: [], errors: ['This text could not be read. Check the CSV or tab-separated format and try again.'] } })
    }
  }

  async function previewFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    invalidatePreview()
    const currentRevision = revision.current
    setReading(true)
    try {
      const result = await readAllocationFile(file, defaults)
      if (currentRevision === revision.current) setPreview({ name: file.name, result })
    } catch {
      if (currentRevision === revision.current) setPreview({ name: file.name, result: { rows: [], errors: ['This file could not be read. Save a new CSV or XLSX file and try again.'] } })
    } finally {
      setReading(false)
      event.target.value = ''
    }
  }

  const validation = preview ? calculateAllocation(preview.result.rows, '0') : null
  const previewErrors = preview ? [
    ...preview.result.errors,
    ...(preview.result.errors.length === 0 ? validation?.errors.map(error => error.message) ?? [] : []),
    ...(preview.result.rows.length === 0 && preview.result.errors.length === 0 ? ['No size rows found. Add a size and quantity for at least one row.'] : []),
  ] : []
  const canApply = preview !== null && previewErrors.length === 0 && preview.result.rows.length > 0 && validation?.valid === true && !reading

  return (
    <details className={styles.importPanel}>
      <summary><span><Upload size={17} aria-hidden="true" /> {labels.pasteOrImportASizeList}</span><ChevronDown size={17} aria-hidden="true" /></summary>
      <div className={styles.importBody}>
        <div className={styles.importIntro}>
          <p>{labels.useCsvTabSeparatedTextOrAnExcel} <strong>{labels.headerSize}</strong> {labels.wordAnd} <strong>{labels.headerQuantity}</strong> {labels.areRequiredOptionalColumnsModelColorSystem}</p>
          <button type="button" className={styles.textButton} onClick={onDownloadTemplate} disabled={busy !== null}><Download size={16} aria-hidden="true" /> {translate(busy === 'template' ? 'Preparing…' : 'Download XLSX template')}</button>
        </div>

        <fieldset className={styles.defaults} disabled={reading}>
          <legend>{labels.defaultsForMissingOptionalValues}</legend>
          <div className={styles.defaultFields}>
            <label htmlFor="import-model">{labels.modelReference}<input id="import-model" maxLength={64} value={defaults.model} placeholder={labels.optional} onChange={event => updateDefaults({ model: event.target.value })} /></label>
            <label htmlFor="import-color">{labels.color}<input id="import-color" maxLength={32} value={defaults.color} placeholder={labels.optional} onChange={event => updateDefaults({ color: event.target.value })} /></label>
            <label htmlFor="import-system">{labels.sizeSystem}<SystemSelect id="import-system" label={labels.defaultImportSizeSystem} value={defaults.system} onChange={system => updateDefaults({ system })} /></label>
          </div>
        </fieldset>

        <label className={styles.pasteLabel} htmlFor="allocation-paste">{labels.pasteSizeCounts}</label>
        <textarea id="allocation-paste" value={text} disabled={reading} onChange={event => { invalidatePreview(); setText(event.target.value) }} placeholder={translate('size,quantity\n42,10\n43,8')} aria-describedby="import-format-help" spellCheck={false} />
        <p id="import-format-help" className={styles.help}>{labels.aTwoColumnSizeQuantityListAlsoWorks} {MAX_INPUT_ROWS} {labels.rows2MibPerFile}</p>
        <div className={styles.importActions}>
          <button type="button" className={styles.secondaryButton} disabled={!text.trim() || reading} onClick={previewText}>{labels.previewPastedRows}</button>
          <span className={styles.or}>{labels.wordOr}</span>
          <input ref={fileInput} type="file" accept=".csv,.xlsx" className={styles.srOnly} tabIndex={-1} aria-label={labels.importCsvOrXlsxFile} disabled={reading} onChange={previewFile} />
          <button type="button" className={styles.secondaryButton} disabled={reading} onClick={() => fileInput.current?.click()}><FileSpreadsheet size={17} aria-hidden="true" /> {translate(reading ? 'Reading file…' : 'Choose CSV / XLSX')}</button>
        </div>

        {preview && (
          <section className={styles.preview} aria-labelledby="import-preview-title">
            <div className={styles.previewHeader}><h3 id="import-preview-title">{labels.importPreview}</h3><span>{translate(preview.name)}</span></div>
            {previewErrors.length > 0 ? (
              <div className={styles.errorBox} role="alert"><strong>{labels.importNeedsAttentionYourCurrentSizeListIs}</strong><ul>{previewErrors.map((error, index) => <li key={index}>{translate(error)}</li>)}</ul></div>
            ) : (
              <p className={styles.previewReady}>{preview.result.rows.length} {labels.rowsReadyReviewTheValuesBelowThenApply}</p>
            )}
            {preview.result.rows.length > 0 && (
              <div className={`${styles.tableScroll} ${styles.previewScroll}`} role="region" aria-label={labels.importPreviewRows} tabIndex={0}>
                <table className={styles.previewTable}><caption className={styles.srOnly}>{labels.importedValuesAwaitingExplicitApproval}</caption><thead><tr><th scope="col">{labels.modelReference}</th><th scope="col">{labels.color}</th><th scope="col">{labels.system}</th><th scope="col">{labels.size}</th><th scope="col">{labels.pairs}</th></tr></thead>
                  <tbody>{preview.result.rows.map((row, index) => <tr key={`${row.id}-${index}`}><td>{row.model || '—'}</td><td>{row.color || '—'}</td><td>{translate(FOOTWEAR_SYSTEMS.find(system => system.value === row.system)?.label ?? row.system)}</td><td>{row.size}</td><td>{translate(row.quantity)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
            <div className={styles.applyRow}>
              <p>{translate(existingRows > 0 ? `Applying replaces all ${existingRows} current input rows and clears manual adjustments.` : 'Nothing changes until you apply this preview.')}</p>
              <button type="button" className={styles.primaryButton} disabled={!canApply} onClick={() => {
                if (!canApply || !preview) return
                onApply(preview.result.rows)
                setPreview(null)
              }}>{translate(existingRows > 0 ? 'Replace size list' : 'Apply imported rows')}</button>
            </div>
          </section>
        )}
      </div>
    </details>
  )
}
