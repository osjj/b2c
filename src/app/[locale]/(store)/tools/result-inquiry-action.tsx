'use client'

import { useRef, useState, type FormEvent } from 'react'
import { getPathname, Link, useRouter } from '@/i18n/navigation'
import { useToolCopy } from '@/i18n/use-tool-copy'
import { pushDataLayerEvent } from '@/lib/analytics-events'
import type { ResultTool } from './result-inquiry'

interface ResultInquiryActionProps {
  tool: ResultTool
  valid: boolean
  prepare: () => string
  className: string
}

/** The result and page-end buttons share one form so both read the current inputs. */
export function ResultInquiryAction({ tool, valid, prepare, className }: ResultInquiryActionProps) {
  const { labels, locale } = useToolCopy()
  const router = useRouter()
  const [error, setError] = useState('')
  const notice = useRef<HTMLDivElement>(null)
  const source = `tool-${tool}`
  const quote = `/quote?source=${source}`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      if (!valid) throw new Error(labels.resultInquiryInvalid)
      const url = prepare()
      setError('')
      router.push(url)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : labels.resultInquiryStorage)
      requestAnimationFrame(() => notice.current?.focus())
      return
    }
    try {
      pushDataLayerEvent({ event: 'internal_link_click', cta_source: source, link_path: '/quote' })
    } catch {
      // Browser analytics blockers should not turn a successful handoff into an error.
    }
  }

  return (
    <form id={`${tool}-inquiry`} action={getPathname({ href: '/quote', locale })} onSubmit={submit}>
      <button type="submit" className={className} data-source={source} disabled={!valid}>
        {tool === 'ppe-calculator' ? labels.calculatorInquiryAction : labels.complianceInquiryAction}
      </button>
      {error && (
        <div role="alert" ref={notice} tabIndex={-1} className="mt-3 scroll-mt-48 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          {error}
          <Link className="flex min-h-11 items-center font-semibold underline" href={quote} data-source={source}>
            {labels.resultInquiryBlank}
          </Link>
        </div>
      )}
    </form>
  )
}
