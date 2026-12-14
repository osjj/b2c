import { z } from 'zod'
import type { Locale } from '@/i18n/routing'
import { getToolCopy } from '@/lib/tool-copy'
import { defineResultInquiry, INQUIRY_MESSAGE_LIMIT } from '../result-inquiry'
import { decodeLabel } from './parser'

export const EXAMPLES = [
  'EN ISO 20345:2022 S3 SR HRO CI M',
  'EN ISO 20345:2011 S3 SRC HRO',
  'EN ISO 20345:2022 S1PL SR FO',
  'ASTM F2413-18 M I/75 C/75 EH PR',
  'EN ISO 20345:2022 S7 WR M SC LG',
]

/** Decoder contexts also appear inside generated warnings, beyond the message template boundaries. */
export function footwearCopy(locale: Locale) {
  const { labels, text } = getToolCopy(locale)
  return {
    labels,
    text: (value: string) => text(value)
      .replaceAll('(year unspecified)', labels.yearUnspecified)
      .replaceAll('Standard unspecified', labels.standardUnspecified),
  }
}

export function footwearLabelReport(input: string, locale: Locale, decoded = decodeLabel(input)) {
  const { labels, text } = footwearCopy(locale)
  return [
    labels.safetyFootwearLabelDecoder,
    ...(EXAMPLES.includes(input) ? [labels.toolExampleState] : []),
    labels.toolInputReport, input,
    ...decoded.warnings.map(warning => text(warning)),
    ...decoded.unknown.map(token => `${labels.toolMissingShort} — ${text(token)}`),
    ...decoded.matches.map(({ code, context }) => `${text(context)} · ${code.code} — ${text(code.name)}\n${text(code.description)}`),
    labels.thisExplainsLabelTextOnlyVerifyTheModel,
  ].join('\n\n')
}

export const complianceInquiry = defineResultInquiry('compliance-checker', z.string().min(1).max(INQUIRY_MESSAGE_LIMIT), (input, locale) => {
  const decoded = decodeLabel(input)
  if (!decoded.matches.length) return null
  return [getToolCopy(locale).labels.complianceInquiryRequest, footwearLabelReport(input, locale, decoded)].join('\n\n')
})
