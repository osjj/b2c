import { MAX_REPLY_HTML_BYTES, normalizeReplyLink } from '@/lib/mailbox/reply-body'
import { MAIL_SIGNATURE_LOGO_ATTRIBUTES, signaturePartAttributes } from '@/lib/mailbox/signature'

export type ReplyContent = { text: string; html?: string }
export const MAX_REPLY_TEXT_LENGTH = 100_000

const tags = new Set(['strong', 'em', 'u', 'p', 'div', 'br', 'ol', 'ul', 'li', 'blockquote'])
const blocks = new Set(['P', 'DIV', 'OL', 'UL', 'LI', 'BLOCKQUOTE', 'TABLE', 'TR'])
const skip = new Set(['script', 'style', 'template', 'iframe', 'object', 'embed', 'meta', 'link', 'title', 'noscript', 'form', 'textarea', 'button', 'video', 'audio'])
const encoder = new TextEncoder()

export function fitsReplyHtml(html: string) {
  return html.length <= MAX_REPLY_HTML_BYTES && encoder.encode(html).byteLength <= MAX_REPLY_HTML_BYTES
}

// Build new semantic elements; never attach nodes, resource URLs or arbitrary styles from a paste.
function copyNode(node: Node, target: Node, depth: number) {
  if (node.nodeType === Node.TEXT_NODE) {
    target.appendChild(document.createTextNode(node.textContent || ''))
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE || depth > 64) return
  const source = node as HTMLElement
  if (source.namespaceURI !== 'http://www.w3.org/1999/xhtml') return
  const name = source.tagName.toLowerCase()
  if (skip.has(name)) return
  // The empty typing line before a newly inserted signature is editor UI.
  if (name === 'p' && source.hasAttribute('data-mailbox-entry') && !source.textContent?.trim() && !source.querySelector('img')) return
  const tag = name === 'b' ? 'strong' : name === 'i' ? 'em' : name
  const signatureAttributes = signaturePartAttributes(tag, source.getAttribute('data-mail-signature-part'))
  let parent = target
  if (tag === 'a') {
    const href = normalizeReplyLink(source.getAttribute('href') || '')
    if (href) {
      const anchor = document.createElement('a')
      anchor.setAttribute('href', href)
      parent = target.appendChild(anchor)
    }
  } else if (tag === 'img') {
    if (source.getAttribute('src') === MAIL_SIGNATURE_LOGO_ATTRIBUTES.src) {
      const logo = document.createElement('img')
      for (const [name, value] of Object.entries(MAIL_SIGNATURE_LOGO_ATTRIBUTES)) logo.setAttribute(name, value)
      target.appendChild(logo)
      return
    }
    const description = source.getAttribute('alt')
    if (description) target.appendChild(document.createTextNode(description))
    return
  } else if (tags.has(tag) || signatureAttributes) {
    parent = target.appendChild(document.createElement(tag))
  } else if (tag === 'span') {
    if (/^(bold|[6-9]00)$/.test(source.style.fontWeight)) parent = parent.appendChild(document.createElement('strong'))
    if (source.style.fontStyle === 'italic') parent = parent.appendChild(document.createElement('em'))
    if (source.style.textDecorationLine.split(/\s+/).includes('underline')) parent = parent.appendChild(document.createElement('u'))
  }
  if (signatureAttributes && parent !== target) {
    for (const [key, value] of Object.entries(signatureAttributes)) (parent as HTMLElement).setAttribute(key, value)
  }
  for (const child of node.childNodes) copyNode(child, parent, depth + 1)
}

export function safeReplyFragment(html: string) {
  const template = document.createElement('template')
  template.innerHTML = html
  const fragment = document.createDocumentFragment()
  for (const child of template.content.childNodes) copyNode(child, fragment, 0)
  return fragment
}

export function plainReplyFragment(text: string) {
  const fragment = document.createDocumentFragment()
  text.replace(/\r\n?/g, '\n').split('\n').forEach((line, index) => {
    if (index) fragment.append(document.createElement('br'))
    if (line) fragment.append(document.createTextNode(line))
  })
  return fragment
}

function readableText(node: Node, ordinal?: number): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent || ''
  const tag = node.nodeName
  if (tag === 'BR') return '\n'
  let text = ''
  let number = 0
  for (const child of node.childNodes) {
    if (blocks.has(child.nodeName) && text && !text.endsWith('\n')) text += '\n'
    const childText = readableText(child, tag === 'OL' && child.nodeName === 'LI' ? ++number : undefined)
    if (tag === 'TR' && child.nodeName === 'TD' && childText.trim() && text && !/\s$/.test(text)) text += ' '
    text += childText
  }
  if (tag === 'LI') return (ordinal ? ordinal + '. ' : '• ') + text + '\n'
  if (tag === 'A') {
    const href = (node as HTMLAnchorElement).getAttribute('href')
    if (href && text !== href) return text + ' <' + href + '>'
  }
  if ((tag === 'TR' || tag === 'TABLE') && text && !text.endsWith('\n')) return text + '\n'
  return ['P', 'DIV', 'BLOCKQUOTE'].includes(tag) ? text + '\n' : text
}

export function readReplyContent(editor: ParentNode): ReplyContent {
  const template = document.createElement('template')
  for (const child of editor.childNodes) copyNode(child, template.content, 0)
  if (!template.content.textContent?.trim()) return { text: '', html: undefined }
  const text = readableText(template.content).replace(/\u00a0/g, ' ').trimEnd()
  return { text, html: text.trim() ? template.innerHTML : undefined }
}

export function restoredReplyContent(content: ReplyContent): ReplyContent {
  if (content.html && fitsReplyHtml(content.html)) {
    const safe = readReplyContent(safeReplyFragment(content.html))
    if (safe.text.trim() && safe.text.length <= MAX_REPLY_TEXT_LENGTH && safe.html && fitsReplyHtml(safe.html)) return safe
  }
  return { text: content.text, html: undefined }
}

