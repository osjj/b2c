'use client'
import { useState } from 'react'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { AlertTriangle, Braces, HelpCircle } from 'lucide-react'
import type { GloveDecodeResult, GloveDecodedSection, GloveFieldStatus } from '@/lib/glove-marking-decoder'
import styles from './decoder.module.css'

const STATUS_LABELS: Record<GloveFieldStatus, string> = {
  rated: 'Rated field',
  'not-tested': 'No established result',
  'below-level-1': 'Below level 1',
  unresolved: 'Unresolved',
}

function MarkingWarnings({ warnings }: { warnings: string[] }) {
  const { labels, text } = useToolCopy()
  if (warnings.length === 0) return null
  return <div className={styles.warningBox}><div><AlertTriangle size={17} aria-hidden="true" /><strong>{labels.detailsToKeepWithThisInterpretation}</strong></div><ul>{warnings.map((warning, index) => <li key={index}>{text(warning)}</li>)}</ul></div>
}

function UnresolvedText({ values, title }: { values: string[]; title: string }) {
  const { labels, text } = useToolCopy()
  if (values.length === 0) return null
  return <div className={styles.unknownBox}><h4><HelpCircle size={16} aria-hidden="true" />{text(title)}</h4><p>{labels.theseDetailsHaveNotBeenInterpretedKeepThem}</p><ul>{values.map((value, index) => <li key={index}><code>{value}</code></li>)}</ul></div>
}

function DecodedSection({ section, index }: { section: GloveDecodedSection; index: number }) {
  const { labels, text } = useToolCopy()
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <article className={styles.standardSection} aria-labelledby={`glove-section-${index}`}>
      <header className={styles.standardHeader}>
        <div><p className={styles.eyebrow}>{labels.standardSection} {index + 1}</p><h3 id={`glove-section-${index}`}><span>{text(section.standard === 'EN388' ? 'EN 388' : 'EN 407')}</span><span className={styles.edition}>{text(section.edition ?? 'Edition unresolved')}</span></h3></div>
        <span className={styles.parseBadge}>{text(section.complete ? 'Supplied fields read' : 'Unresolved details')}</span>
      </header>
      <dl className={styles.sectionContext}><div><dt>{labels.referenceContext}</dt><dd>{section.context || labels.noSupportedEditionEstablished}</dd></div><div><dt>{labels.observedMarking}</dt><dd><code>{section.marking || labels.noPerformanceCodeIdentified}</code></dd></div></dl>
      {section.fields.length > 0 ? <>
        <div className={styles.explorer}>
          <p>{labels.toolGlovePicker}</p>
          <div>
            {section.fields.map(field => (
              <button type="button" key={field.position} aria-pressed={selected === field.position}
                aria-label={`${labels.position} ${field.position} · ${field.code} · ${text(field.name)}`}
                aria-controls={`glove-fields-${index}`}
                onClick={() => setSelected(selected === field.position ? null : field.position)}>
                {field.code}
              </button>
            ))}
          </div>
          {selected !== null && <button type="button" className={styles.textButton} onClick={() => setSelected(null)}>{labels.toolFullList}</button>}
        </div>
        <div className={styles.fieldGrid} id={`glove-fields-${index}`} aria-live="polite">
          {section.fields.filter(field => selected === null || field.position === selected).map(field => <div key={`${field.position}-${field.name}`} className={`${styles.fieldCard} ${field.status === 'unresolved' ? styles.unresolvedField : ''}`}>
        <div className={styles.fieldTop}><div><p>{labels.position} {field.position}</p><h4>{text(field.name)}</h4></div><span className={styles.fieldCode}>{field.code}</span></div>
        <span className={styles.fieldStatus} data-status={field.status}>{text(STATUS_LABELS[field.status])}</span>
        <p className={styles.fieldMeaning}>{text(field.meaning)}</p>
      </div>)}
        </div>
      </> : <div className={styles.noFields}><HelpCircle size={20} aria-hidden="true" /><p>{labels.noEditionDependentFieldsAreShownForThis}</p></div>}
      <MarkingWarnings warnings={section.warnings} />
      <UnresolvedText values={section.unknown} title={labels.unresolvedSectionText} />
    </article>
  )
}

export function DecodedSections({ result, hasInput }: { result: GloveDecodeResult; hasInput: boolean }) {
  const { labels, text } = useToolCopy()
  if (result.inputError) return <div id="glove-input-error" className={styles.errorBox} role="alert"><strong>{labels.reviewTheInputBeforeDecoding}</strong><p>{text(result.inputError)}</p><p>{labels.theInputHasBeenRetainedSoYouCan}</p></div>
  if (!hasInput) return <div className={styles.emptyResult}><Braces size={30} aria-hidden="true" /><h3>{labels.theLabelSDetailsWillAppearHere}</h3><p>{labels.pasteAFullStandardReferenceAndPerformanceCode}</p><div className={styles.emptyCodes} aria-hidden="true"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span></div></div>

  return <div className={styles.decodedContent}>
    {result.sections.map((section, index) => <DecodedSection key={JSON.stringify([section.id, section.standard, section.edition, section.marking])} section={section} index={index} />)}
    <MarkingWarnings warnings={result.warnings} />
    <UnresolvedText values={result.unknown} title={labels.unresolvedInputText} />
    {!result.hasDecodedFields && <p className={styles.unresolvedHelp}>{labels.noPerformanceFieldsCouldBeDecodedWithA}</p>}
  </div>
}
