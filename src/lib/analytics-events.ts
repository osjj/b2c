import { isAnalyticsExcludedLocation } from './analytics-scope'

type DataLayerValue = string | number | boolean | null | undefined

type DataLayerPayload = {
  event: string
  source?: never
  medium?: never
  campaign?: never
} & Record<string, DataLayerValue>

type WindowWithDataLayer = Window & {
  dataLayer?: DataLayerPayload[]
}

// Public form placements and tool attribution labels emitted by the storefront.
// The /quote source query can also contain arbitrary customer-supplied text.
const rfqSources = new Set([
  'construction-footwear-guide', 'mining-quarry-solution', 'demolition-crew-kit', 'bulk-ppe-document-request',
  'frp-helmet-spec-request',
  'FAST RFQ', 'Quote drawer', 'Quote page', 'Header Request Quote',
  'Hero Get Instant Quote', 'Hero FAST RFQ', 'Quote section form',
  'About hero supplier inquiry', 'About new supplier inquiry form',
  'tool-size-guide', 'tool-size-guide-bulk-allocation', 'tool-size-guide-bulk-rfq',
  'tool-size-guide-custom-allocator', 'tool-size-guide-sidebar',
  'tool-footwear-size-allocation', 'tool-glove-marking-decoder',
  'tool-footwear-label-glove-decoder', 'tool-hard-hat-class-decoder',
  'tool-compliance-checker', 'tool-ppe-calculator', 'tool-ppe-calculator-csv-export',
  'tool-ppe-logo-preview', 'home-logo-preview',
])

function isRfqSource(value: string): boolean {
  return rfqSources.has(value) ||
    (value.length <= 80 && /^(?:page|category|blog|tool)(?:-[a-z0-9]+)+$/.test(value))
}

type BusinessEvent =
  | { event: 'rfq_form_submit'; form_id: 'quote_request_form'; quote_type: 'fast_rfq'; inquiry_id: string; cta_source: string }
  | { event: 'quote_submit'; form_id: 'quote_list'; quote_type: 'quote_list'; has_file: boolean; item_count: number }
  | { event: 'add_to_quote'; item_id: string; item_name: string; item_sku?: string; quantity: number; cta_source: 'product_add_to_quote' }

export function trackBusinessEvent(payload: BusinessEvent) {
  if (typeof window === 'undefined') return
  try {
    const fields = payload.event === 'rfq_form_submit' && !isRfqSource(payload.cta_source)
      ? { ...payload, cta_source: 'other' }
      : payload
    // The storefront's Zaraz AllTracks action forwards this single push to GA4.
    pushDataLayerEvent({
      ...fields,
      // Quote URLs and referrers can contain free-form source parameters.
      page_location: window.location.origin + window.location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    })
  } catch {
    // Tracking is best-effort even if a browser extension blocks or replaces the tag.
  }
}

export function pushDataLayerEvent(payload: DataLayerPayload) {
  if (typeof window === 'undefined' || isAnalyticsExcludedLocation(window.location)) return

  const targetWindow = window as WindowWithDataLayer
  targetWindow.dataLayer = targetWindow.dataLayer || []
  // Also guard against extra keys from spread objects overriding GA4 acquisition via Zaraz.
  const fields = { ...payload }
  delete fields.source
  delete fields.medium
  delete fields.campaign
  targetWindow.dataLayer.push(fields)
}
