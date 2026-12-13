'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useToolCopy } from '@/i18n/use-tool-copy'
import theme from './tools-theme.module.css'

/** Mount with a key matching the current reading so an earlier copy can't confirm new data. */
export function CopyInterpretation({ report, selection = false }: { report: string; selection?: boolean }) {
  const { labels } = useToolCopy()
  const [state, setState] = useState<'ready' | 'busy' | 'done' | 'manual'>('ready')
  const label = selection ? labels.toolHatCopy : labels.toolCopyReading
  const success = selection ? labels.toolHatCopied : labels.toolCopiedReading
  async function copy() {
    setState('busy')
    try {
      await navigator.clipboard.writeText(report)
      setState('done')
    } catch {
      setState('manual')
    }
  }
  return (
    <div className={theme.copyArea}>
      <button type="button" onClick={copy} disabled={state === 'busy'} className={theme.utility}>
        {state === 'done' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        <span aria-live="polite">{state === 'done' ? success : label}</span>
      </button>
      {state === 'manual' && (
        <label>
          <span role="status">{labels.toolSelectText}</span>
          <textarea readOnly value={report} onFocus={event => event.currentTarget.select()} />
        </label>
      )}
    </div>
  )
}
