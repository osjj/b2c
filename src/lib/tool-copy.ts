import type { Locale } from '@/i18n/routing'
import en from '../messages/en/tools.json'
import fr from '../messages/fr/tools.json'
import es from '../messages/es/tools.json'

export type ToolMessageKey = keyof typeof en
const keys = Object.keys(en) as ToolMessageKey[]
const sourceKeys = new Map(keys.map(key => [en[key], key]))

/** Insert values without interpreting their contents as markup, format strings or expressions. */
export function fillToolMessage(message: string, ...values: Array<string | number>) {
  return message.replace(/%(\d+)/g, (_, index: string) => String(values[Number(index) - 1] ?? ''))
}

const templates = keys.filter(key => /%\d/.test(en[key]) && en[key].replace(/%\d+/g, '').trim().length >= 4)
  .map(key => ({ key, parts: en[key].split(/%\d+/) }))
  .sort((a, b) => b.parts.join('').length - a.parts.join('').length)

/** Match legacy table-driven decoder messages, leaving any buyer-supplied label fragments intact. */
function matchTemplate(input: string, parts: string[]) {
  if (!input.startsWith(parts[0]) || !input.endsWith(parts[parts.length - 1])) return
  let cursor = parts[0].length
  const values: string[] = []
  for (let i = 1; i < parts.length; i++) {
    const end = i === parts.length - 1 ? input.length - parts[i].length : input.indexOf(parts[i], cursor)
    if (end < cursor) return
    values.push(input.slice(cursor, end))
    cursor = end + parts[i].length
  }
  return values
}

export function getToolCopy(locale: Locale) {
  const labels: typeof en = locale === 'fr' ? fr : locale === 'es' ? es : en
  function text(value: string): string
  function text<T extends string | number | null | undefined>(value: T): string | Exclude<T, string>
  function text(value: string | number | null | undefined) {
    if (typeof value !== 'string' || locale === 'en' || !value) return value
    const normalized = value.trim().replace(/\s+/g, ' ')
    const key = sourceKeys.get(normalized)
    if (key) return labels[key]
    for (const { key: template, parts } of templates) {
      const values = matchTemplate(normalized, parts)
      if (values) return fillToolMessage(labels[template], ...values.map(v => {
        const nested = sourceKeys.get(v)
        return nested ? labels[nested] : v
      }))
    }
    return value
  }
  return { labels, text, locale }
}

/** Only localize descriptive fields. JSON-LD vocabulary, paths and standard identifiers stay stable. */
export function localizeToolMetadata<T>(locale: Locale, value: T): T {
  if (locale === 'en') return value
  const { text } = getToolCopy(locale)
  const fields = new Set(['name', 'text', 'title', 'absolute', 'description', 'keywords', 'alt', 'headline', 'step', 'featureList'])
  function visit(entry: unknown, field: string): unknown {
    if (typeof entry === 'string') return fields.has(field) ? text(entry) : entry
    if (Array.isArray(entry)) return entry.map(item => visit(item, field))
    if (entry && typeof entry === 'object' && Object.getPrototypeOf(entry) === Object.prototype) {
      return Object.fromEntries(Object.entries(entry).map(([key, item]) => [key, visit(item, key)]))
    }
    return entry
  }
  return visit(value, '') as T
}
