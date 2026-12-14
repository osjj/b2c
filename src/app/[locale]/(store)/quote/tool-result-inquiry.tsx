'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { Link } from '@/i18n/navigation'
import { useToolCopy } from '@/i18n/use-tool-copy'
import { QuoteRequestForm } from '@/modules/home-new/components/QuoteRequestForm'
import { complianceInquiry } from '../tools/compliance-checker/inquiry'
import { calculatorInquiry } from '../tools/ppe-calculator/inquiry'
import { INQUIRY_MESSAGE_LIMIT, type ResultTool } from '../tools/result-inquiry'

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  return () => window.removeEventListener('storage', callback)
}

export function ToolResultInquiry({ tool, draftId }: { tool: ResultTool; draftId: string }) {
  const { locale, labels } = useToolCopy()
  const calculator = tool === 'ppe-calculator'
  const inquiry = calculator ? calculatorInquiry : complianceInquiry
  const stored = useSyncExternalStore(subscribe, () => inquiry.read(draftId), () => undefined)
  const message = useMemo(() => inquiry.restore(stored ?? null, draftId, locale), [draftId, stored, inquiry, locale])

  if (stored === undefined) return <p role="status">{labels.resultInquiryLoading}</p>

  return (
    <div className="space-y-5">
      <aside role={message ? 'status' : 'alert'} className={message
        ? 'rounded-xl border bg-secondary/30 p-5 text-sm'
        : 'rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950'}>
        <p>{message
          ? (calculator ? labels.calculatorInquiryReview : labels.complianceInquiryReview)
          : labels.resultInquiryMissing}</p>
        <Link href={`/tools/${tool}`} className="mt-1 inline-flex min-h-11 items-center font-semibold underline">
          {calculator ? labels.calculatorInquiryReturn : labels.complianceInquiryReturn}
        </Link>
      </aside>
      <QuoteRequestForm
        key={message ? draftId : 'missing'}
        source={`tool-${tool}`}
        initialMessage={message ?? ''}
        messageMaxLength={message ? INQUIRY_MESSAGE_LIMIT : 1000}
      />
    </div>
  )
}
