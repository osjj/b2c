'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { CopyPlus, Minus, Plus, Trash2 } from 'lucide-react'
import { fillToolMessage } from '@/lib/tool-copy'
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
  onAdd: (repeatProduct: boolean) => void
  onRemove: (id: string) => void
}

export function AllocationInputTable({ rows, errors, onEdit, onAdd, onRemove }: AllocationInputTableProps) {
  const { labels, text, locale } = useToolCopy()
  return (
    <>
        <div className={styles.tableScroll} role="region" aria-label={labels.editableFootwearSizeCounts} tabIndex={0}>
          <table className={styles.inputTable}>
            <caption className={styles.srOnly}>{labels.enterAModelColorSizeSystemSizeAnd}</caption>
            <thead><tr><th scope="col">#</th><th scope="col">{labels.modelReference} <span>{labels.optional}</span></th><th scope="col">{labels.color} <span>{labels.optional}</span></th><th scope="col">{labels.sizeSystem}</th><th scope="col">{labels.size}</th><th scope="col">{labels.quantity} <span>{labels.pairs}</span></th><th scope="col"><span className={styles.srOnly}>{labels.remove}</span></th></tr></thead>
            <tbody>{rows.map((row, index) => {
              const rowErrors = errors.filter(error => error.rowId === row.id)
              const errorId = `input-errors-${row.id}`
              const describedBy = rowErrors.length ? errorId : undefined
              const quantity = /^\d+$/.test(row.quantity.trim()) ? Number(row.quantity) : NaN
              const canIncrement = !row.quantity.trim() || (quantity >= 1 && quantity < 100000)
              const canDecrement = quantity > 1 && quantity <= 100000
              return (
                <tr key={row.id} id={`input-row-${row.id}`} className={rowErrors.length ? styles.invalidRow : undefined}>
                  <th scope="row" className={styles.rowNumber}>#{index + 1}</th>
                  <td data-label={labels.modelReference}><input id={`${row.id}-model`} aria-label={text(`Row ${index + 1} model or reference`)} value={row.model} placeholder={labels.eGBootA} maxLength={64} onChange={event => onEdit(row.id, { model: event.target.value })} /></td>
                  <td data-label={labels.color}><input aria-label={text(`Row ${index + 1} color`)} value={row.color} placeholder={labels.eGBlack} maxLength={32} onChange={event => onEdit(row.id, { color: event.target.value })} /></td>
                  <td data-label={labels.sizeSystem}><SystemSelect label={text(`Row ${index + 1} size system`)} value={row.system} onChange={system => onEdit(row.id, { system })} /></td>
                  <td data-label={labels.size}><input id={`${row.id}-size`} aria-label={text(`Row ${index + 1} size`)} value={row.size} inputMode="decimal" placeholder="42" onChange={event => onEdit(row.id, { size: event.target.value })} aria-invalid={rowErrors.some(error => error.message.startsWith('Size ')) || undefined} aria-describedby={describedBy} /></td>
                  <td data-label={`${labels.quantity} · ${labels.pairs}`}>
                    <div className={styles.stepper}>
                      <button type="button" aria-label={fillToolMessage(labels.allocationLess, index + 1)} disabled={!canDecrement} onClick={() => onEdit(row.id, { quantity: String(quantity - 1) })}><Minus size={16} aria-hidden="true" /></button>
                      <input aria-label={text(`Row ${index + 1} quantity in pairs`)} value={row.quantity} inputMode="numeric" placeholder="10" onChange={event => onEdit(row.id, { quantity: event.target.value })} aria-invalid={rowErrors.some(error => error.message.startsWith('Quantity ')) || undefined} aria-describedby={describedBy} />
                      <button type="button" aria-label={fillToolMessage(labels.allocationMore, index + 1)} disabled={!canIncrement} onClick={() => onEdit(row.id, { quantity: String((quantity || 0) + 1) })}><Plus size={16} aria-hidden="true" /></button>
                    </div>
                    {rowErrors.length > 0 && <ul id={errorId} className={styles.rowErrors}>{rowErrors.map((error, issueIndex) => <li key={issueIndex}>{text(error.message)}</li>)}</ul>}
                  </td>
                  <td><button type="button" className={styles.iconButton} aria-label={text(`Remove row ${index + 1}`)} onClick={() => onRemove(row.id)}><Trash2 size={17} aria-hidden="true" /></button></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      <div className={styles.tableFooter}>
        <button type="button" className={styles.primaryButton} onClick={() => onAdd(false)} disabled={rows.length >= MAX_INPUT_ROWS}><Plus size={16} aria-hidden="true" /> {labels.addRow}</button>
        <button type="button" className={styles.secondaryButton} onClick={() => onAdd(true)} disabled={rows.length >= MAX_INPUT_ROWS}><CopyPlus size={16} aria-hidden="true" /> {labels.allocationAddSize}</button>
        <p>{rows.length.toLocaleString(locale)} / {MAX_INPUT_ROWS} {labels.rowsWholePairsOnlySizesInHalfSteps}</p>
      </div>
    </>
  )
}
