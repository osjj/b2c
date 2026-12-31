import type { Locale } from '@/i18n/routing'

interface Block {
  id?: string
  type: string
  data: Record<string, unknown>
}

interface EditorJSContent {
  time?: number
  version?: string
  blocks: Block[]
}

export interface TocItem {
  id: string
  title: string
}

export function blogSectionId(blockId?: string): string | undefined {
  return blockId && /^[\w-]+$/.test(blockId) ? `blog-section:${blockId}` : undefined
}

// Translated HTML preserves English hrefs. Shared Editor.js IDs survive heading
// edits and let the renderer resolve these links without a second article query.
const sectionAliases: ReadonlyArray<{
  slug: string
  locales: readonly Locale[]
  fragments: Readonly<Record<string, string>>
}> = [
  {
    slug: 'construction-respiratory-protection',
    locales: ['es', 'fr'],
    fragments: {
      'check-the-niosh-approval-before-ordering': '9zfqjer64r',
    },
  },
  {
    slug: 'osha-ppe-requirements-construction',
    locales: ['es'],
    fragments: {
      '20252026-osha-proper-fit-rule-effective-dates-compliance-checklist': 'e6r8x2xaj8',
      'where-are-a-worksites-minimum-ppe-requirements-posted': 'cpoj00fn2s',
      'the-legal-framework-where-construction-ppe-requirements-come-from': '1mfxe23h4z',
    },
  },
]

export function getBlogSectionLinks(
  slug: string | undefined,
  locale: Locale | undefined,
  content: EditorJSContent | null | undefined,
): ReadonlyMap<string, string> | undefined {
  if (!locale || !content?.blocks?.length) return
  const article = sectionAliases.find(entry => entry.slug === slug && entry.locales.includes(locale))
  if (!article) return

  const headings = content.blocks.filter(block => block.type === 'header')
  const links = new Map<string, string>()
  for (const [fragment, blockId] of Object.entries(article.fragments)) {
    const matches = headings.filter(block => block.id === blockId)
    if (matches.length !== 1 || matches[0].data.level !== 2) continue
    const section = blogSectionId(blockId)
    if (section) links.set(fragment, section)
  }
  return links.size ? links : undefined
}

export function slugifyHeading(text: string): string {
  const plain = text
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

  return plain
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()
}

export function extractTocFromContent(
  content: EditorJSContent | null | undefined,
): TocItem[] {
  if (!content?.blocks?.length) return []

  const items: TocItem[] = []
  const seen = new Set<string>()

  for (const block of content.blocks) {
    if (block.type !== 'header') continue
    const level = (block.data?.level ?? 2) as number
    if (level !== 2) continue

    const rawText = (block.data?.text ?? '') as string
    const title = stripHtml(rawText)
    if (!title) continue

    let id = slugifyHeading(rawText)
    if (!id) continue

    let suffix = 2
    while (seen.has(id)) {
      id = `${slugifyHeading(rawText)}-${suffix++}`
    }
    seen.add(id)

    items.push({ id, title })
  }

  return items
}
