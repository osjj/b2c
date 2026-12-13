'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import theme from '../tools-theme.module.css'

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { ArrowDown, ArrowDownToLine, ArrowRight, Check, Fan, HardHat, Info, Move, Pin, RotateCcw, Shield, Unplug, X, Zap } from 'lucide-react'
import { CopyInterpretation } from '../copy-interpretation'
import styles from './decoder.module.css'

const LINK_SOURCE = 'tool-hard-hat-class-decoder'

const IMPACT_OPTIONS = [
  {
    id: 'top',
    label: 'Top impact only',
    description: 'Falling objects above the worker are the main head hazard.',
  },
  {
    id: 'top-side',
    label: 'Top and side impact',
    description: 'The worker may hit or be struck from the side, not only from above.',
  },
] as const

const ELECTRICAL_OPTIONS = [
  {
    id: 'none',
    label: 'No electrical exposure',
    description: 'General jobsite impact protection is the main requirement.',
  },
  {
    id: 'low',
    label: 'Possible low-voltage exposure',
    description: 'General electrical protection is useful, but high-voltage exposure is not expected.',
  },
  {
    id: 'high',
    label: 'Electrical work or higher exposure',
    description: 'Use non-vented electrical-rated head protection and confirm the label.',
  },
  {
    id: 'conductive',
    label: 'Need maximum ventilation only',
    description: 'Only choose conductive Class C where electrical exposure is controlled out.',
  },
] as const

type ImpactOptionId = (typeof IMPACT_OPTIONS)[number]['id']
type ElectricalOptionId = (typeof ELECTRICAL_OPTIONS)[number]['id']

function getRecommendation(impact: ImpactOptionId, electrical: ElectricalOptionId) {
  const type = impact === 'top-side' ? 'Type II' : 'Type I'
  const classCode =
    electrical === 'high'
      ? 'Class E'
      : electrical === 'low'
        ? 'Class G'
        : electrical === 'conductive'
          ? 'Class C'
          : 'Class G'

  const warnings: string[] = []

  if (electrical === 'conductive') {
    warnings.push('Class C hard hats do not provide electrical protection and should only be used where electrical hazards are controlled out.')
  }

  if (electrical === 'high') {
    warnings.push('Vented shells usually are not Class E. Confirm the ANSI/ISEA Z89.1 label before buying.')
  }

  if (electrical === 'none') {
    warnings.push('Class G is a conservative construction baseline. Class C can be considered only when ventilation is the priority and electrical hazards are not present.')
  }

  if (impact === 'top-side') {
    warnings.push('Type II is useful for lateral impact risk, scaffold work, climbing-style helmets, and complex equipment zones.')
  }

  return { type, classCode, notes: warnings }
}

const ICONS = {
  top: ArrowDownToLine,
  'top-side': Move,
  none: Unplug,
  low: Shield,
  high: Zap,
  conductive: Fan,
}

interface Conditions {
  impact: ImpactOptionId
  electrical: ElectricalOptionId
}

const initial: Conditions = { impact: 'top', electrical: 'low' }

export function HardHatDecoder() {
  const { labels, text } = useToolCopy()
  const [current, setCurrent] = useState(initial)
  const [pinned, setPinned] = useState<Conditions | null>(null)

  function describe({ impact, electrical }: Conditions) {
    const result = getRecommendation(impact, electrical)
    const impactOption = IMPACT_OPTIONS.find(option => option.id === impact) ?? IMPACT_OPTIONS[0]
    const electricalOption = ELECTRICAL_OPTIONS.find(option => option.id === electrical) ?? ELECTRICAL_OPTIONS[1]
    return {
      ...result,
      impactOption, electricalOption,
      heading: `${text(result.type)} · ${text(result.classCode)}`,
      choices: [text(impactOption.label), text(electricalOption.label)].join(' / '),
      notes: result.notes.map(note => text(note)),
    }
  }

  const result = describe(current)
  const comparison = pinned && describe(pinned)
  const sameChoices = pinned?.impact === current.impact && pinned.electrical === current.electrical
  const report = [
    labels.hardHatClassDecoder2, result.choices,
    `${labels.recommendedStartingPoint} — ${result.heading}`,
    text(result.impactOption.description), text(result.electricalOption.description),
    ...result.notes, labels.useThisAsAPurchasingStartingPointThe,
  ].join('\n')

  return (
    <div className={styles.layout}>
      <section id="hard-hat-decoder" data-tool-panel aria-labelledby="hard-hat-decoder-heading" tabIndex={-1}
        className={`${theme.panel} ${styles.form}`}>
        <div className={styles.top}>
          <h2 id="hard-hat-decoder-heading" className={theme.stepTitle}>{labels.toolHatOptions}</h2>
          <button type="button" onClick={() => { setCurrent(initial); setPinned(null) }}>
            <RotateCcw size={15} aria-hidden="true" />{labels.reset}
          </button>
        </div>

        <fieldset>
          <legend><span>01</span>{labels.impactExposure}</legend>
          <div className={styles.options}>
            {IMPACT_OPTIONS.map(option => (
              <Choice key={option.id} group="impact" option={option} selected={option.id === current.impact}
                onChoose={() => setCurrent({ ...current, impact: option.id })} />
            ))}
          </div>
          <p>{text(result.impactOption.description)}</p>
        </fieldset>
        <fieldset>
          <legend><span>02</span>{labels.electricalExposure}</legend>
          <div className={styles.options}>
            {ELECTRICAL_OPTIONS.map(option => (
              <Choice key={option.id} group="electrical" option={option} selected={option.id === current.electrical}
                onChoose={() => setCurrent({ ...current, electrical: option.id })} />
            ))}
          </div>
          <p>{text(result.electricalOption.description)}</p>
        </fieldset>

        <Link className={styles.guide} href="/blog/type-1-vs-type-2-hard-hats">
          {labels.readTypeIIiGuide}<ArrowRight size={16} aria-hidden="true" />
        </Link>
        <a className={styles.jump} href="#hat-result">{result.heading}<ArrowDown size={17} aria-hidden="true" /></a>
      </section>

      <aside id="hat-result" data-tool-results tabIndex={-1} className={`${theme.panel} ${styles.result}`}>
        <div className={styles.readout} aria-live="polite" aria-atomic="true">
          <HardHat size={32} aria-hidden="true" />
          <div>
            <p>{labels.recommendedStartingPoint}</p>
            <h2 key={result.heading}>{result.heading}</h2>
          </div>
        </div>
        {comparison && (
          <div className={styles.comparison}>
            <div className={styles.top}>
              <strong>{labels.toolPinnedReading}</strong>
              <button type="button" aria-label={labels.toolUnpin} onClick={() => setPinned(null)}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p><b>{comparison.heading}</b> · {comparison.choices}</p>
            {sameChoices ? <p>{labels.toolCompareTip}</p> : (
              <>
                {comparison.notes.map(note => <p className={styles.notice} key={note}><Info size={16} aria-hidden="true" />{note}</p>)}
                <p><b>{labels.toolHatChanged}</b> · {result.choices}</p>
              </>
            )}
          </div>
        )}

        <ul className={styles.checks}>
          <li><Check size={17} aria-hidden="true" /><span><b>{text(result.type)}</b> {labels.matchesTheSelectedImpactDirectionStartingPoint}</span></li>
          <li><Check size={17} aria-hidden="true" /><span><b>{text(result.classCode)}</b> {labels.isTheElectricalClassStartingPointToVerify}</span></li>
        </ul>
        {result.notes.map(note => <p className={styles.notice} key={note}><Info size={16} aria-hidden="true" />{note}</p>)}
        <p className={styles.caveat}>{labels.useThisAsAPurchasingStartingPointThe}</p>
        <div className={styles.actions}>
          <CopyInterpretation key={result.choices} report={report} selection />
          <button type="button" className={theme.utility} onClick={() => setPinned(pinned ? null : current)}>
            {pinned ? <X size={16} aria-hidden="true" /> : <Pin size={16} aria-hidden="true" />}
            {pinned ? labels.toolUnpin : labels.toolComparePin}
          </button>
        </div>
        <div className={styles.links}>
          <Link href="/downloads/construction-ppe-rfq-template" data-source={LINK_SOURCE}>
            {labels.addToRfqTemplate}<ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link href="/quote" data-source={LINK_SOURCE}>{labels.requestHeadProtectionQuote}</Link>
        </div>
      </aside>
    </div>
  )
}

interface ChoiceProps {
  group: 'impact' | 'electrical'
  option: (typeof IMPACT_OPTIONS | typeof ELECTRICAL_OPTIONS)[number]
  selected: boolean
  onChoose: () => void
}

function Choice({ group, option, selected, onChoose }: ChoiceProps) {
  const { text } = useToolCopy()
  const Icon = ICONS[option.id]
  return (
    <label className={styles.choice}>
      <input type="radio" name={group} value={option.id} checked={selected} onChange={onChoose} />
      <Icon size={21} aria-hidden="true" />
      <span>{text(option.label)}</span>
    </label>
  )
}
