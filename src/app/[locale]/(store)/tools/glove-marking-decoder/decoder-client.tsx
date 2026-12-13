'use client'
import { useLocale } from 'next-intl'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { ArrowDown, ArrowRight, Check, Clipboard, Copy, FileText, RotateCcw, Undo2 } from 'lucide-react'
import { buildGloveMarkingReport, decodeGloveMarking, MAX_GLOVE_INPUT_LENGTH, type GloveDecodeContext, type GloveStandard } from '@/lib/glove-marking-decoder'
import { GLOVE_EDITIONS, GLOVE_EXAMPLES } from '@/lib/glove-marking-reference'
import { saveGloveMarkingInquiry } from '@/lib/glove-marking-inquiry'
import theme from '../tools-theme.module.css'
import styles from './decoder.module.css'
import { DecodedSections } from './decoded-sections'

export function GloveMarkingDecoder() {
  const { labels, text } = useToolCopy()
  const locale = useLocale()
  const router = useRouter()
  const [input, setInput] = useState('')
  const [standard, setStandard] = useState<GloveStandard | ''>('')
  const [edition, setEdition] = useState('')
  const [copying, setCopying] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [actionError, setActionError] = useState('')
  const [manualReport, setManualReport] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ input: string; standard: GloveStandard | ''; edition: string } | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const revision = useRef(0)
  const reportTextarea = useRef<HTMLTextAreaElement>(null)
  const fallback = useMemo<GloveDecodeContext | undefined>(() => {
    if (!standard || !edition || !GLOVE_EDITIONS[standard].some(option => option.value === edition)) return undefined
    return { standard, edition }
  }, [standard, edition])
  const result = useMemo(() => decodeGloveMarking(input, fallback), [input, fallback])
  const report = useMemo(() => buildGloveMarkingReport(input, fallback, locale), [input, fallback, locale])
  const canUseReport = result.hasDecodedFields && !result.inputError && report !== null
  const hasInput = input.trim().length > 0

  function clearFeedback() {
    revision.current += 1
    setFeedback('')
    setActionError('')
    setManualReport(null)
  }

  function replaceInput(value: string) {
    clearFeedback()
    if (standard || (input && !GLOVE_EXAMPLES.some(example => example.input === input))) {
      setSaved({ input, standard, edition })
    }
    setInput(value)
    setStandard('')
    setEdition('')
    if (!value) inputRef.current?.focus()
  }

  function restoreInput() {
    if (!saved) return
    clearFeedback()
    setInput(saved.input)
    setStandard(saved.standard)
    setEdition(saved.edition)
    setSaved(null)
    inputRef.current?.focus()
  }

  async function copyReport() {
    if (!canUseReport || report === null || copying) return
    const copyRevision = revision.current
    setCopying(true)
    setFeedback('')
    setActionError('')
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.')
      await navigator.clipboard.writeText(report)
      if (copyRevision === revision.current) {
        setManualReport(null)
        setFeedback('Complete interpretation report copied, including the original input, warnings and unresolved details.')
      }
    } catch {
      if (copyRevision === revision.current) {
        setManualReport(report)
        setFeedback('Your browser could not copy the report automatically. The complete report is available below for manual copying.')
      }
    } finally {
      setCopying(false)
    }
  }

  function prepareInquiry() {
    if (!canUseReport) return
    setActionError('')
    setFeedback('')
    try {
      router.push(saveGloveMarkingInquiry(input, fallback, locale))
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The RFQ could not be prepared in this browser. Copy the report and add it to a normal quote request.')
    }
  }

  return (
    <div className={styles.workbench}>
      <section data-tool-panel className={`${theme.panel} ${styles.inputPanel}`} aria-labelledby="glove-input-title">
        <div className={styles.panelHeading}>
          <h2 id="glove-input-title" className={theme.stepTitle}><span>01</span>{labels.pasteTheGloveMarking}</h2>
          <button type="button" className={styles.textButton} onClick={() => replaceInput('')} disabled={!input && !standard}>
            <RotateCcw size={15} aria-hidden="true" />{labels.clearReset}
          </button>
        </div>
        <p className={styles.panelDescription}>{labels.includeTheFullStandardReferenceItsEditionAnd}</p>
        <div className={styles.editor}>
          <div className={styles.inputLabel}>
            <label htmlFor="glove-marking-input">{labels.labelText}</label>
            <span id="glove-character-limit" className={input.length > MAX_GLOVE_INPUT_LENGTH ? styles.overLimit : undefined}>
              {input.length.toLocaleString(locale)} / {MAX_GLOVE_INPUT_LENGTH.toLocaleString(locale)} {labels.wordCharacters}
            </span>
          </div>
          <textarea id="glove-marking-input" ref={inputRef} value={input} rows={3} spellCheck={false}
            onChange={event => { clearFeedback(); setSaved(null); setInput(event.target.value) }}
            placeholder={'EN388:2016+A1:2018 4X43CP\nEN407:2020 X1XXXX'}
            aria-invalid={Boolean(result.inputError) || undefined}
            aria-describedby={`glove-input-help glove-character-limit${result.inputError ? ' glove-input-error' : ''}`} />
          <p id="glove-input-help" className={styles.help}>{labels.upTo} {MAX_GLOVE_INPUT_LENGTH.toLocaleString(locale)} {labels.charactersAnd8StandardSectionsExtraTextIs}</p>
          {saved && <button className={styles.textButton} type="button" onClick={restoreInput}>
            <Undo2 size={15} aria-hidden="true" />{labels.toolUndoReplace}
          </button>}
          <div className={styles.examples}>
            <h3>{labels.tryAnExample}</h3>
            {GLOVE_EXAMPLES.map(example => (
              <button type="button" key={example.label} onClick={() => replaceInput(example.input)}
                aria-pressed={input === example.input && !standard}>
                {text(example.label)}
                {input === example.input && !standard ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>

        <fieldset className={styles.contextPanel}>
          <legend>{labels.codeOnlyContext} <span>{labels.optional}</span></legend>
          <p>{labels.chooseBothValuesOnlyIfTheCodeIs}</p>
          <div>
            <label htmlFor="glove-standard">{labels.standard}</label>
            <select id="glove-standard" value={standard} onChange={event => {
              const value = event.target.value
              if (value !== '' && value !== 'EN388' && value !== 'EN407') return
              clearFeedback()
              setStandard(value)
              setEdition('')
            }}>
              <option value="">{labels.useLabelReferences}</option>
              <option value="EN388">{labels.en388Mechanical}</option>
              <option value="EN407">{labels.en407Thermal}</option>
            </select>
          </div>
          <div>
            <label htmlFor="glove-edition">{labels.exactEdition}</label>
            <select id="glove-edition" value={edition} disabled={!standard} onChange={event => { clearFeedback(); setEdition(event.target.value) }}>
              <option value="">{labels.selectAnEditionExplicitly}</option>
              {standard && GLOVE_EDITIONS[standard].map(option => <option key={option.value} value={option.value}>{text(option.label)}</option>)}
            </select>
          </div>
          <p className={styles.contextState}>{fallback ? <>{labels.explicitContext} <strong>{text(fallback.standard === 'EN388' ? 'EN 388' : 'EN 407')}:{text(fallback.edition)}</strong>{labels.matchingMissingReferencesCanUseThisContext}</> : standard ? labels.selectAnEditionToActivateThisContextNo : labels.noFallbackSelectedMissingOrUnsupportedEditionsRemain}</p>
        </fieldset>
        {hasInput && <a href="#glove-results" className={`${theme.utility} ${styles.jump}`}>{labels.toolReadResult}<ArrowDown size={16} aria-hidden="true" /></a>}
        <div className={styles.scopeNote}><Clipboard size={17} aria-hidden="true" /><p>{labels.thisExplainsMarkingTextItDoesNotValidate}</p></div>
      </section>

      <section data-tool-results id="glove-results" tabIndex={-1} className={`${theme.panel} ${styles.resultsPanel}`} aria-labelledby="glove-results-title">
        <div className={styles.panelHeading}>
          <h2 id="glove-results-title" className={theme.stepTitle}><span>02</span>{labels.yourMarkingInterpretation}</h2>
          {canUseReport && <a href="#glove-report-title" className={styles.textButton}>{labels.toolGloveJump}<ArrowDown size={15} aria-hidden="true" /></a>}
        </div>
        <p className={styles.resultDescription}>{labels.fieldRatingsDescribeTheirIndividualTestCategoriesThey}</p>
        <DecodedSections result={result} hasInput={hasInput} />
        {hasInput && <a href="#glove-marking-input" className={styles.textButton}>{labels.toolBackToInput}</a>}
      </section>

      <section className={styles.reportPanel} aria-labelledby="glove-report-title">
        <div className={styles.reportIntro}><p className={styles.eyebrow}>{labels.text03KeepTheCompleteContext}</p><h2 id="glove-report-title">{labels.shareTheInterpretationIncludingItsLimits}</h2><p>{labels.theCompleteReportIncludesYourInputExplicitContext}</p></div>
        <div className={styles.reportActions}><button type="button" className={styles.secondaryButton} disabled={!canUseReport || copying} onClick={copyReport}><Copy size={17} aria-hidden="true" />{text(copying ? 'Copying…' : 'Copy complete report')}</button><button type="button" className={styles.primaryButton} disabled={!canUseReport} onClick={prepareInquiry}>{labels.prepareRfq} <ArrowRight size={17} aria-hidden="true" /></button></div>
        {!canUseReport && <p className={styles.reportHint}>{labels.aReportBecomesAvailableWhenAtLeastOne}</p>}
        <p className={styles.liveStatus} role="status" aria-live="polite">{text(feedback)}</p>
        {actionError && <div className={styles.errorBox} role="alert"><strong>{text(actionError)}</strong><p>{labels.yourInputAndInterpretationAreRetainedHereYou}</p></div>}
        {manualReport !== null && <div className={styles.manualCopy}><div><label htmlFor="glove-manual-report"><FileText size={17} aria-hidden="true" /> {labels.completeReportForManualCopying}</label><button type="button" className={styles.textButton} onClick={() => { reportTextarea.current?.focus(); reportTextarea.current?.select() }}>{labels.selectFullReport}</button></div><p id="glove-manual-copy-help">{labels.selectTheReportThenUseYourDeviceS}</p><textarea ref={reportTextarea} id="glove-manual-report" readOnly value={manualReport} aria-describedby="glove-manual-copy-help" spellCheck={false} /></div>}
      </section>
    </div>
  )
}
