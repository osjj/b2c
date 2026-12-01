'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { Plus, Trash2 } from 'lucide-react'
import { FOOTWEAR_SYSTEMS, MAX_INPUT_ROWS, type AllocationInputRow, type AllocationIssue, type FootwearSizeSystem } from '@/lib/footwear-size-allocation'
import styles from './allocation.module.css'

interface SystemSelectProps {
  id?: string
  label: string
  value: FootwearSizeSystem
  onChange: (value: FootwearSizeSystem) => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}

export function SystemSelect({ id, label, value, onChange, disabled, invalid, describedBy }: SystemSelectProps) {
  const { text } = useToolCopy()
  return (
    <select id={id} aria-label={text(label)} value={value} disabled={disabled} aria-invalid={invalid || undefined} aria-describedby={describedBy}
      onChange={event => {
        const system = FOOTWEAR_SYSTEMS.find(item => item.value === event.target.value)
        if (system) onChange(system.value)
      }}>
      {FOOTWEAR_SYSTEMS.map(system => <option key={system.value} value={system.value}>{text(system.label)}</option>)}
    </select>
  )
}

interface AllocationInputTableProps {
  rows: AllocationInputRow[]
  errors: AllocationIssue[]
  onEdit: (id: string, patch: Partial<Pick<AllocationInputRow, 'model' | 'color' | 'system' | 'size' | 'quantity'>>) => void
  onAdd: () => void
  onRemove: (id: string) => void
}

export function AllocationInputTable({ rows, errors, onEdit, onAdd, onRemove }: AllocationInputTableProps) {
  const { labels, text, locale } = useToolCopy()
  return (
    <>
      {rows.length === 0 ? (
        <div className={styles.emptyInput}>
          <div className={styles.emptyGrid} aria-hidden="true"><span>{labels.sizeUpper}</span><span>{labels.pairsUpper}</span><span>—</span><span>—</span></div>
          <h3>{labels.startWithYourSizeCounts}</h3>
          <p>{labels.addARowForEachSizeOrOpen}</p>
          <button type="button" className={styles.primaryButton} onClick={onAdd}><Plus size={17} aria-hidden="true" /> {labels.addFirstRow}</button>
        </div>
      ) : (
        <div className={styles.tableScroll} role="region" aria-label={labels.editableFootwearSizeCounts} tabIndex={0}>
          <table className={styles.inputTable}>
            <caption className={styles.srOnly}>{labels.enterAModelColorSizeSystemSizeAnd}</caption>
            <thead><tr><th scope="col">#</th><th scope="col">{labels.modelReference} <span>{labels.optional}</span></th><th scope="col">{labels.color} <span>{labels.optional}</span></th><th scope="col">{labels.sizeSystem}</th><th scope="col">{labels.size}</th><th scope="col">{labels.quantity} <span>{labels.pairs}</span></th><th scope="col"><span className={styles.srOnly}>{labels.remove}</span></th></tr></thead>
            <tbody>{rows.map((row, index) => {
              const rowErrors = errors.filter(error => error.rowId === row.id)
              const errorId = `input-errors-${row.id}`
              const describedBy = rowErrors.length ? errorId : undefined
              return (
                <tr key={row.id} id={`input-row-${row.id}`} className={rowErrors.length ? styles.invalidRow : undefined}>
                  <th scope="row" className={styles.rowNumber}>{index + 1}</th>
                  <td><input aria-label={text(`Row ${index + 1} model or reference`)} value={row.model} placeholder={labels.eGBootA} maxLength={64} onChange={event => onEdit(row.id, { model: event.target.value })} aria-invalid={rowErrors.length > 0 || undefined} aria-describedby={describedBy} /></td>
                  <td><input aria-label={text(`Row ${index + 1} color`)} value={row.color} placeholder={labels.eGBlack} maxLength={32} onChange={event => onEdit(row.id, { color: event.target.value })} aria-invalid={rowErrors.length > 0 || undefined} aria-describedby={describedBy} /></td>
                  <td><SystemSelect label={text(`Row ${index + 1} size system`)} value={row.system} onChange={system => onEdit(row.id, { system })} invalid={rowErrors.length > 0} describedBy={describedBy} /></td>
                  <td><input aria-label={text(`Row ${index + 1} size`)} value={row.size} inputMode="decimal" placeholder="42" onChange={event => onEdit(row.id, { size: event.target.value })} aria-invalid={rowErrors.length > 0 || undefined} aria-describedby={describedBy} /></td>
                  <td><input aria-label={text(`Row ${index + 1} quantity in pairs`)} value={row.quantity} inputMode="numeric" placeholder="10" onChange={event => onEdit(row.id, { quantity: event.target.value })} aria-invalid={rowErrors.length > 0 || undefined} aria-describedby={describedBy} />
                    {rowErrors.length > 0 && <ul id={errorId} className={styles.rowErrors}>{rowErrors.map((error, issueIndex) => <li key={issueIndex}>{text(error.message)}</li>)}</ul>}
                  </td>
                  <td><button type="button" className={styles.iconButton} aria-label={text(`Remove row ${index + 1}`)} onClick={() => onRemove(row.id)}><Trash2 size={17} aria-hidden="true" /></button></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
      <div className={styles.tableFooter}>
        {rows.length > 0 && <button type="button" className={styles.secondaryButton} onClick={onAdd} disabled={rows.length >= MAX_INPUT_ROWS}><Plus size={16} aria-hidden="true" /> {labels.addRow}</button>}
        <p>{rows.length.toLocaleString(locale)} / {MAX_INPUT_ROWS} {labels.rowsWholePairsOnlySizesInHalfSteps}</p>
      </div>
    </>
  )
}
