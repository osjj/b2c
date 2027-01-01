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

export interface BlogFaqItem {
  question: string
  answer: string
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function cleanText(html: string): string {
  return decodeHtmlEntities(
    html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function listItemsToText(items: unknown): string {
  if (!Array.isArray(items)) return ''
  return items
    .map((item) => {
      if (typeof item === 'string') return cleanText(item)
      if (item && typeof item === 'object' && 'content' in item) {
        return cleanText(String((item as { content?: unknown }).content ?? ''))
      }
      return ''
    })
    .filter(Boolean)
    .join('; ')
}

export function extractFaqFromContent(
  content: EditorJSContent | null | undefined,
): BlogFaqItem[] {
  if (!content?.blocks?.length) return []

  const blocks = content.blocks
  const faqStartIdx = blocks.findIndex((block) => {
    if (block.type !== 'header') return false
    const level = Number(block.data?.level ?? 2)
    if (level !== 2) return false
    const title = cleanText(String(block.data?.text ?? ''))
    return /^(?:frequently asked questions|questions fréquentes|foire aux questions|preguntas frecuentes|faqs?)\b/iu.test(
      title.normalize('NFC'),
    )
  })

  if (faqStartIdx === -1) return []

  const items: BlogFaqItem[] = []
  let pendingQuestion: string | null = null
  let pendingAnswers: string[] = []

  const flushPending = () => {
    if (pendingQuestion && pendingAnswers.length > 0) {
      items.push({
        question: pendingQuestion,
        answer: pendingAnswers.join(' ').trim(),
      })
    }
    pendingQuestion = null
    pendingAnswers = []
  }

  for (let i = faqStartIdx + 1; i < blocks.length; i += 1) {
    const block = blocks[i]

    if (block.type === 'delimiter') {
      break
    }

    if (block.type === 'header') {
      const level = Number(block.data?.level ?? 2)
      if (level <= 2) {
        break
      }

      flushPending()
      const headingText = cleanText(String(block.data?.text ?? ''))
      if (headingText) {
        pendingQuestion = headingText
      }
      continue
    }

    if (block.type === 'paragraph') {
      const rawHtml = String(block.data?.text ?? '').trim()
      if (!rawHtml) continue

      // Pattern A/B: starts with <strong>Question?</strong> or <b>Question?</b>
      const boldLeadMatch = /^<(?:strong|b)>([\s\S]+?)<\/(?:strong|b)>\s*([\s\S]*)$/i.exec(rawHtml)
      if (boldLeadMatch) {
        const candidateQ = cleanText(boldLeadMatch[1])
        const trailingAnswer = cleanText(boldLeadMatch[2])
        if (candidateQ.endsWith('?')) {
          flushPending()
          if (trailingAnswer) {
            items.push({ question: candidateQ, answer: trailingAnswer })
          } else {
            pendingQuestion = candidateQ
          }
          continue
        }
      }

      const plain = cleanText(rawHtml)
      if (pendingQuestion && plain) {
        pendingAnswers.push(plain)
      }
      continue
    }

    if (block.type === 'list' && pendingQuestion) {
      const text = listItemsToText(block.data?.items)
      if (text) {
        pendingAnswers.push(text)
      }
    }
  }

  flushPending()
  return items
}
