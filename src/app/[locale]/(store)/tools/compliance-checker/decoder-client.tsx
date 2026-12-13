'use client'

import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Check, Info, RotateCcw, ScanLine, Undo2, X } from 'lucide-react'
import { useToolCopy } from '@/i18n/use-tool-copy'
import { CopyInterpretation } from '../copy-interpretation'
import theme from '../tools-theme.module.css'
import { STANDARD_LABEL } from './data'
import { decodeLabel } from './parser'
import styles from './decoder.module.css'

const EXAMPLES = [
  'EN ISO 20345:2022 S3 SR HRO CI M',
  'EN ISO 20345:2011 S3 SRC HRO',
  'EN ISO 20345:2022 S1PL SR FO',
  'ASTM F2413-18 M I/75 C/75 EH PR',
  'EN ISO 20345:2022 S7 WR M SC LG',
]

export function ComplianceDecoder() {
  const { labels, text } = useToolCopy()
  const editor = useRef<HTMLTextAreaElement>(null)
  const [input, setInput] = useState(EXAMPLES[0])
  const [previous, setPrevious] = useState<string | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const { matches, warnings, unknown } = useMemo(() => decodeLabel(input), [input])
  const sample = EXAMPLES.includes(input)

  function replace(value: string) {
    if (input.trim() && !sample) setPrevious(input)
    setInput(value)
    setFocus(null)
    if (!value) editor.current?.focus()
  }

  const report = [
    labels.safetyFootwearLabelDecoder,
    labels.toolInputReport, input,
    ...warnings.map(warning => text(warning)),
    ...unknown.map(token => `${labels.toolMissingShort} — ${text(token)}`),
    ...matches.map(({ code, context }) => `${text(context)} · ${code.code} — ${text(code.name)}\n${text(code.description)}`),
    labels.thisExplainsLabelTextOnlyVerifyTheModel,
  ].join('\n\n')

  return (
    <div className={styles.layout}>
      <section id="label-input" data-tool-panel aria-labelledby="label-input-heading" className={`${theme.panel} ${styles.editor}`}>
        <div className={styles.heading}>
          <h2 id="label-input-heading" className={theme.stepTitle}><span>01</span>{labels.pasteTheLabel}</h2>
          <button type="button" className={styles.textButton} disabled={!input} onClick={() => replace('')}>
            {sample ? <ScanLine size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
            {sample ? labels.toolEnterOwn : labels.toolResetInput}
          </button>
        </div>
        <label htmlFor="label">{labels.typeOrPasteTheMarkingFromTheTongue}</label>
        <textarea ref={editor} id="label" value={input} spellCheck={false} rows={3}
          onChange={event => { setInput(event.target.value); setFocus(null); setPrevious(null) }}
          placeholder={labels.eGEnIso203452022S3Sr} />
        <div className={styles.stats} role="status">
          <span><strong>{matches.length}</strong>{labels.toolCodesShort}</span>
          <span data-attention={unknown.length > 0}><strong>{unknown.length}</strong>{labels.toolMissingShort}</span>
        </div>
        {previous !== null && (
          <button type="button" className={styles.textButton} onClick={() => { setInput(previous); setFocus(null); setPrevious(null) }}>
            <Undo2 size={15} aria-hidden="true" />{labels.toolUndoReplace}
          </button>
        )}
        <a className={styles.jump} href="#label-results">{labels.toolReadResult}<ArrowDown size={16} aria-hidden="true" /></a>
        <h3>{labels.tryASampleMarking}</h3>
        <div className={styles.samples}>
          {EXAMPLES.map(example => (
            <button key={example} type="button" onClick={() => replace(example)} aria-pressed={input === example}>
              {example}{input === example ? <Check size={16} aria-hidden="true" /> : <RotateCcw size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <p className={styles.note}><Info size={17} aria-hidden="true" />{labels.thisExplainsLabelTextOnlyVerifyTheModel}</p>
      </section>

      <section id="label-results" tabIndex={-1} data-tool-results className={`${theme.panel} ${styles.output}`} aria-labelledby="label-results-heading">
        <div className={styles.heading}>
          <h2 id="label-results-heading" className={theme.stepTitle}><span>02</span>{labels.toolReadingTitle}</h2>
          {sample && <span className={styles.sampleBadge}>{labels.toolExampleState}</span>}
        </div>
        {warnings.length > 0 && <div className={styles.warning} role="status">
          <h3>{labels.checkTheStandardAndEdition}</h3>
          <ul>{warnings.map(warning => <li key={warning}>{text(warning)}</li>)}</ul>
        </div>}
        {unknown.length > 0 && <div className={styles.warning} role="status">
          <h3>{labels.unrecognisedOrUnresolvedMarkings}</h3>
          <ul>{unknown.map(token => <li key={token}><code>{text(token)}</code></li>)}</ul>
          <p>{labels.theseTokensWereNotInterpretedConfirmThemAgainst}</p>
        </div>}
        {matches.length > 0 ? (
          <div data-testid="decoded-codes">
            <p>{labels.toolCodePicker}</p>
            <div className={styles.codes}>
              {matches.map(({code, context}, index) => (
                <button type="button" key={`${context}-${code.code}`} aria-pressed={focus === index}
                  aria-controls="code-meanings" aria-label={`${code.code} · ${text(context)}`}
                  onClick={() => setFocus(index === focus ? null : index)}>
                  {code.code}
                  {matches.some(other => other.code.code === code.code && other.context !== context) && <small>{text(context)}</small>}
                </button>
              ))}
              {focus !== null && <button type="button" className={styles.textButton} onClick={() => setFocus(null)}>{labels.toolFullList}</button>}
            </div>
            <ul id="code-meanings" className={styles.readings} aria-live="polite">
              {matches.map(({ code, context }, index) => (focus === null || focus === index) && (
                <li key={`${context}-${code.code}`}>
                  <code>{code.code}</code>
                  <div>
                    <h3>{text(code.name)}</h3>
                    <small>{text(context)} · {text(STANDARD_LABEL[code.standard])}</small>
                    <p>{text(code.description)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className={styles.placeholder}>{labels.pasteAMarkingLike} <code>{labels.s3SrcHro}</code> {labels.wordOr}{' '}
            <code>{labels.astmF241318MI75C75}</code> {labels.toInterpretSupportedMarkings}</p>
        )}
        <div className={styles.actions}>
          {matches.length > 0 && <CopyInterpretation key={input} report={report} />}
          <a href="#label" className={styles.textButton}><ArrowUp size={16} aria-hidden="true" />{labels.toolBackToInput}</a>
        </div>
      </section>
    </div>
  )
}
