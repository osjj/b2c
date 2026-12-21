'use client'

import { useState } from 'react'
import { ArrowDown, ArrowLeftRight, Check, Copy, Minus, Plus, Ruler } from 'lucide-react'
import { useToolCopy } from '@/i18n/use-tool-copy'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import theme from '../tools-theme.module.css'
import styles from './size-converter.module.css'
import { SIZE_CHART, SYSTEMS, type SizeRow, type System, type TeamSizingSystem } from './data'

function findRow(system: System, value: string) {
  const normalized = value.trim().replace(',', '.')
  if (!/^\d+(?:\.\d*)?$/.test(normalized)) return null

  if (system === 'mm' || system === 'cm') {
    const mm = Number(normalized) * (system === 'cm' ? 10 : 1)
    let best = SIZE_CHART[0]
    let bestDiff = Math.abs(best.mm - mm)
    for (const row of SIZE_CHART) {
      const diff = Math.abs(row.mm - mm)
      if (diff < bestDiff) {
        bestDiff = diff
        best = row
      }
    }
    return bestDiff <= 8 ? best : null
  }

  // Treat equivalent decimal spellings (e.g. JP 28 and 28.0) alike, never match a missing size.
  return SIZE_CHART.find(row => Number(row[system]) === Number(normalized)) ?? null
}

function chartValue(row: SizeRow, system: System, locale: string) {
  if (system === 'cm') return (row.mm / 10).toLocaleString(locale)
  const value = String(row[system])
  return locale === 'fr' || locale === 'es' ? value.replace('.', ',') : value
}

export function SingleSizeConverter({ onTeamSystem }: { onTeamSystem: (system: TeamSizingSystem) => void }) {
  const { labels, text, locale } = useToolCopy()
  const [system, setSystem] = useState<System>(locale === 'fr' || locale === 'es' ? 'eu' : 'usMen')
  const [entry, setEntry] = useState({ system, value: locale === 'fr' || locale === 'es' ? '44' : '10' })
  const [clipboard, setClipboard] = useState<{ mm: number; ok: boolean } | null>(null)
  const sourceRow = findRow(entry.system, entry.value)
  const unavailable = system === 'usWomen' && sourceRow?.usWomen === '—'
  const match = unavailable ? null : sourceRow
  const rows = system === 'usWomen' ? SIZE_CHART.filter(row => row.usWomen !== '—') : SIZE_CHART
  const index = match ? rows.indexOf(match) : -1
  const current = SYSTEMS.find(item => item.key === system) ?? SYSTEMS[0]
  const isLength = entry.system === 'mm' || entry.system === 'cm'
  const measuredMm = isLength ? Number(entry.value.replace(',', '.')) * (entry.system === 'cm' ? 10 : 1) : null
  const approximate = match && measuredMm !== null && Math.abs(match.mm - measuredMm) > 1e-8
  // Keep the original measurement on a round trip, even if the chart uses a nearby length.
  const value = !match || entry.system === system
    ? entry.value
    : measuredMm !== null && (system === 'mm' || system === 'cm')
      ? (measuredMm / (system === 'cm' ? 10 : 1)).toLocaleString(locale, { maximumFractionDigits: 12 })
      : chartValue(match, system, locale)
  const copied = match && clipboard?.mm === match.mm && clipboard.ok

  function changeSystem(next: System) {
    if (next === system) return
    if (!sourceRow) setEntry({ system: next, value: entry.value })
    setSystem(next)
    if (next === 'usMen' || next === 'eu' || next === 'uk') onTeamSystem(next)
  }

  function choose(row: SizeRow) {
    setEntry({ system, value: chartValue(row, system, locale) })
    setClipboard(null)
  }

  async function copySizes(row: SizeRow) {
    const sizes = SYSTEMS.map(s => `${text(s.label)}: ${chartValue(row, s.key, locale)}`).join('\n')
    const note = approximate && measuredMm !== null
      ? `${labels.footLength}: ${measuredMm.toLocaleString(locale, { maximumFractionDigits: 12 })} mm\n${labels.sizeNearest}: ${row.mm} mm\n\n`
      : ''
    try {
      await navigator.clipboard.writeText(note + sizes)
      setClipboard({ mm: row.mm, ok: true })
    } catch {
      setClipboard({ mm: row.mm, ok: false })
    }
  }

  return (
    <section className={`${theme.panel} ${styles.converter}`} data-tool-panel aria-labelledby="converter-heading">
      <div className={styles.head}>
        <span className={styles.icon}><ArrowLeftRight size={21} aria-hidden="true" /></span>
        <h2 id="converter-heading">{labels.instantSizeConverter}</h2>
        <a className={styles.jump} href="#bulk-team-sizing-heading">
          {labels.sizeToTeam}<ArrowDown size={16} aria-hidden="true" />
        </a>
      </div>
      <div className={styles.fields}>
        <div>
          <Label htmlFor="size-system">{labels.yourSizeIsIn}</Label>
          <Select value={system} onValueChange={(v: System) => changeSystem(v)}>
            <SelectTrigger id="size-system"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SYSTEMS.map(s => <SelectItem key={s.key} value={s.key}>{text(s.label)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="size-value">{system === 'mm' || system === 'cm' ? text(current.label) : labels.size}</Label>
          <div className={styles.stepper}>
            <button type="button" aria-label={labels.sizeBelow} disabled={index <= 0} onClick={() => choose(rows[index - 1])}>
              <Minus size={18} aria-hidden="true" />
            </button>
            <Input id="size-value" value={unavailable ? '' : value} inputMode="decimal"
              aria-invalid={!match && !unavailable && !!value.trim()} aria-describedby={!match ? 'size-help' : undefined}
              placeholder={chartValue(rows[0], system, locale) + ' – ' + chartValue(rows[rows.length - 1], system, locale)}
              onChange={event => {
                setEntry({ system, value: event.target.value })
                setClipboard(null)
              }}
            />
            <button type="button" aria-label={labels.sizeAbove} disabled={index < 0 || index === rows.length - 1} onClick={() => choose(rows[index + 1])}>
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      {match ? (
        <>
          <div className={styles.scale}>
            <span>{chartValue(rows[0], system, locale)}</span>
            <input type="range" aria-label={labels.sizeBrowseChart} min={0} max={rows.length - 1}
              value={index} aria-valuetext={`${text(current.label)} ${chartValue(match, system, locale)}`}
              onChange={event => choose(rows[event.target.valueAsNumber])} />
            <span>{chartValue(rows[rows.length - 1], system, locale)}</span>
          </div>
          <div className={styles.equivalents} data-tool-results>
            <div className={styles.bar}>
              <h3 aria-live="polite" aria-atomic="true">
                <Ruler size={18} aria-hidden="true" />
                {approximate ? labels.sizeNearest : labels.footLength}
                <strong>{match.mm} mm</strong>
              </h3>
              <button type="button" aria-live="polite" className={styles.copy} onClick={() => copySizes(match)}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? labels.sizeCopied : labels.sizeCopyMatches}
              </button>
            </div>
            <div className={styles.sizes}>
              {SYSTEMS.map(s => {
                const size = chartValue(match, s.key, locale)
                return (
                  <button key={s.key} type="button" disabled={size === '—'} aria-pressed={s.key === system}
                    aria-label={`${text(s.label)} ${size}`} onClick={() => changeSystem(s.key)}>
                    <span>{text(s.abbr)}</span>
                    <strong>{size}</strong>
                  </button>
                )
              })}
            </div>
            <div className={styles.note}>
              <span>{labels.sizeChooseUnit}</span>
              <span>{labels.astmF2413EnIso20345}</span>
            </div>
            {clipboard?.mm === match.mm && !clipboard.ok && <p role="alert">{labels.sizeCopyError}</p>}
          </div>
        </>
      ) : (
        <div className={styles.help}>
          <p id="size-help" role="status">{unavailable ? labels.sizeUnavailable : value.trim() ? labels.sizeNoMatch : labels.enterASizeToSeeConversionsAcrossUs}</p>
          <div className={styles.choices}>
            {rows.map(row => <button key={row.mm} type="button" onClick={() => choose(row)}>{chartValue(row, system, locale)}</button>)}
          </div>
        </div>
      )}
    </section>
  )
}
