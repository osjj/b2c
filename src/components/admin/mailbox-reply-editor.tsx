'use client'

import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { Bold, Check, ChevronDown, Italic, Link2, List, ListOrdered, Quote, Redo2, RemoveFormatting, Underline, Undo2, Unlink, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { normalizeReplyLink } from '@/lib/mailbox/reply-body'
import { fitsReplyHtml, MAX_REPLY_TEXT_LENGTH, plainReplyFragment, readReplyContent, safeReplyFragment, type ReplyContent } from './mailbox-reply-document'

export interface ReplyEditorHandle {
  focus: () => void
  closeLink: () => boolean
  insertHtml: (html: string, mode?: 'cursor' | 'append') => void
}

export interface ReplyEditorProps extends ReplyContent {
  ref?: Ref<ReplyEditorHandle>
  id: string
  label: string
  placeholder: string
  readOnly: boolean
  onChange: (content: ReplyContent) => void
  onDropFiles?: (files: File[]) => void
  onSubmitShortcut?: () => void
}

const formats = [
  { command: 'bold', label: '加粗', icon: Bold },
  { command: 'italic', label: '斜体', icon: Italic },
  { command: 'underline', label: '下划线', icon: Underline },
  { command: 'insertUnorderedList', label: '项目符号列表', icon: List },
  { command: 'insertOrderedList', label: '编号列表', icon: ListOrdered },
  { command: 'formatBlock', label: '引用段落', icon: Quote },
] as const

function editorSelection(editor: HTMLDivElement | null) {
  const selection = window.getSelection()
  if (!editor || !selection?.rangeCount) return null
  const range = selection.getRangeAt(0)
  return editor.contains(range.commonAncestorContainer) ? range.cloneRange() : null
}

function selectedElement(range: Range) {
  return range.startContainer.nodeType === Node.ELEMENT_NODE
    ? range.startContainer as HTMLElement : range.startContainer.parentElement
}

type SignatureCaret = { range: Range; entry: Element | null; present: boolean }

function restoreSignatureCaret(selection: Selection, caret: SignatureCaret) {
  const range = caret.range.cloneRange()
  if (caret.entry?.isConnected) {
    range.selectNodeContents(caret.entry)
    range.collapse(true)
  }
  selection.removeAllRanges()
  selection.addRange(range)
}

export function MailboxReplyEditor({ ref, id, label, placeholder, text, html, readOnly, onChange, onDropFiles, onSubmitShortcut }: ReplyEditorProps) {
  const host = useRef<HTMLDivElement>(null)
  const savedRange = useRef<Range | null>(null)
  const signatureCarets = useRef(new Map<Element, SignatureCaret>())
  const last = useRef<ReplyContent | null>(null)
  const [active, setActive] = useState<string[]>([])
  const [linkOpen, setLinkOpen] = useState(false)
  const [hasActiveLink, setHasActiveLink] = useState(false)
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const [draggingFiles, setDraggingFiles] = useState(false)
  const linkInput = useRef<HTMLInputElement>(null)

  useLayoutEffect(() => {
    if (!host.current || (last.current?.text === text && last.current.html === html)) return
    host.current.replaceChildren(html ? safeReplyFragment(html) : plainReplyFragment(text))
    last.current = { text, html }
    savedRange.current = null
    signatureCarets.current.clear()
  }, [text, html])

  const remember = useCallback(() => {
    const range = editorSelection(host.current)
    if (!range) return
    savedRange.current = range
    const selected = formats.filter(({ command }) => command === 'formatBlock'
      ? selectedElement(range)?.closest('blockquote') : document.queryCommandState(command)).map(({ command }) => command)
    setActive(previous => previous.join() === selected.join() ? previous : selected)
  }, [])
  useEffect(() => {
    document.addEventListener('selectionchange', remember)
    return () => document.removeEventListener('selectionchange', remember)
  }, [remember])

  useEffect(() => {
    if (linkOpen) linkInput.current?.focus()
  }, [linkOpen])

  function focusEditor() {
    const editor = host.current
    if (!editor) return
    const selection = window.getSelection()
    const prior = editorSelection(editor) || savedRange.current
    editor.focus({ preventScroll: true })
    if (!selection) return
    const range = prior && editor.contains(prior.commonAncestorContainer) ? prior : document.createRange()
    if (range !== prior) { range.selectNodeContents(editor); range.collapse(false) }
    selection.removeAllRanges()
    selection.addRange(range)
  }

  function closeLink() {
    if (!linkOpen) return false
    setLinkOpen(false)
    setError('')
    focusEditor()
    return true
  }

  function publish(inputType?: string) {
    const editor = host.current
    if (!editor || readOnly) return
    const next = readReplyContent(editor)
    if (next.text.length > MAX_REPLY_TEXT_LENGTH || (next.html && !fitsReplyHtml(next.html))) {
      const previous = last.current || { text: '' }
      editor.replaceChildren(previous.html ? safeReplyFragment(previous.html) : plainReplyFragment(previous.text))
      savedRange.current = null
      focusEditor()
      setError('正文最多 100,000 个字符，格式化内容上限为 512 KB。此次输入未添加。')
      return
    }
    if (inputType === 'historyUndo' || inputType === 'historyRedo') {
      const selection = window.getSelection()
      for (const [table, caret] of signatureCarets.current) {
        const present = editor.contains(table)
        if (inputType === 'historyRedo' && present && !caret.present && selection) {
          restoreSignatureCaret(selection, caret)
        }
        if (present !== caret.present) signatureCarets.current.set(table, { ...caret, present })
      }
    }
    if (next.text !== last.current?.text || next.html !== last.current?.html) {
      last.current = next
      onChange(next)
    }
    setError('')
    remember()
  }

  function command(action: string, value?: string) {
    if (readOnly) return
    focusEditor()
    // The browser's editing commands retain native selection, IME and undo history.
    document.execCommand(action, false, value)
    publish()
  }

  function insertHtml(snippetHtml: string, mode: 'cursor' | 'append' = 'cursor') {
    const editor = host.current
    if (!editor || readOnly) return
    const template = document.createElement('template')
    template.content.append(safeReplyFragment(snippetHtml))
    if (!template.innerHTML) return
    if (mode === 'append') {
      const selection = window.getSelection()
      if (!selection) return
      const prior = editorSelection(editor) || savedRange.current
      const bodyCaret = document.createRange()
      if (prior && editor.contains(prior.endContainer)) bodyCaret.setStart(prior.endContainer, prior.endOffset)
      else { bodyCaret.selectNodeContents(editor); bodyCaret.collapse(false) }
      const needsEntry = !editor.textContent?.trim() && !editor.querySelector('img')
      if (needsEntry) {
        const entry = document.createElement('p')
        entry.setAttribute('data-mailbox-entry', '')
        entry.append(document.createElement('br'))
        template.content.prepend(entry)
      }
      editor.focus({ preventScroll: true })
      // Put the caret at the root. Without a boundary Chromium inserts the
      // signature inside the preceding paragraph, list item or link.
      const boundary = needsEntry ? null : document.createElement('span')
      if (boundary) { boundary.contentEditable = 'false'; editor.append(boundary) }
      try {
        const range = document.createRange()
        if (boundary) range.setStartAfter(boundary)
        else range.selectNodeContents(editor)
        selection.removeAllRanges()
        selection.addRange(range)
        document.execCommand('insertHTML', false, template.innerHTML)
      } finally {
        boundary?.remove()
      }
      const caret = { range: bodyCaret, entry: needsEntry ? editor.querySelector('p[data-mailbox-entry]') : null, present: true }
      const insertedRange = editorSelection(editor)
      const table = insertedRange && selectedElement(insertedRange)?.closest('table[data-mail-signature-part="letterhead"]')
      if (table) signatureCarets.current.set(table, caret)
      restoreSignatureCaret(selection, caret)
      publish()
      return
    }
    command('insertHTML', template.innerHTML)
  }

  useImperativeHandle(ref, () => ({ focus: focusEditor, closeLink, insertHtml }))

  function toggleLink() {
    if (readOnly || closeLink()) return
    const range = editorSelection(host.current) || savedRange.current
    savedRange.current = range
    const existingHref = range ? selectedElement(range)?.closest('a')?.getAttribute('href') || '' : ''
    setLink(existingHref)
    setHasActiveLink(Boolean(existingHref))
    setError('')
    setLinkOpen(true)
  }

  function removeLink() {
    if (readOnly) return
    focusEditor()
    const range = editorSelection(host.current)
    if (range?.collapsed) {
      const existing = selectedElement(range)?.closest('a')
      if (existing && host.current?.contains(existing)) {
        range.selectNodeContents(existing)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
    }
    command('unlink')
    setLinkOpen(false)
    setHasActiveLink(false)
  }

  function applyLink() {
    const href = normalizeReplyLink(link.trim())
    if (!href) {
      setError('请输入完整的 http、https 或 mailto 链接。')
      linkInput.current?.focus()
      return
    }
    focusEditor()
    const range = editorSelection(host.current)
    if (!range) return
    if (range.collapsed) {
      const existing = selectedElement(range)?.closest('a')
      if (existing && host.current?.contains(existing)) {
        range.selectNodeContents(existing)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
    }
    if (range.collapsed) {
      const anchor = document.createElement('a')
      anchor.setAttribute('href', href)
      anchor.textContent = href
      command('insertHTML', anchor.outerHTML)
    } else command('createLink', href)
    setLinkOpen(false)
  }

  function paste(transfer: DataTransfer) {
    if (readOnly) return
    const pastedHtml = transfer.getData('text/html')
    const plain = transfer.getData('text/plain')
    if ((pastedHtml && !fitsReplyHtml(pastedHtml)) || plain.length > MAX_REPLY_TEXT_LENGTH) {
      setError('粘贴内容过长，请分段编辑。')
      return
    }
    const template = document.createElement('template')
    if (pastedHtml) template.content.append(safeReplyFragment(pastedHtml))
    if (!template.content.textContent?.trim()) template.content.replaceChildren(plainReplyFragment(plain))
    if (template.innerHTML) command('insertHTML', template.innerHTML)
    else if (transfer.files.length) {
      if (onDropFiles) onDropFiles(Array.from(transfer.files))
      else setError('请通过「添加附件」附上文件。')
    }
  }

  return (
    <div className={`min-w-0 rounded-lg border border-slate-200/90 bg-background transition-colors focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-400/25 dark:border-border ${draggingFiles ? 'border-blue-500 ring-2 ring-blue-400/35' : ''}`}>
      <div role="group" aria-label={`${label}格式`} className="flex flex-wrap items-center gap-0.5 border-b border-blue-100 bg-blue-50/45 p-1 dark:border-border dark:bg-blue-950/25">
        {formats.map(({ command: action, label, icon: Icon }) => <Button key={action} type="button" size="icon-sm"
          variant="ghost" aria-pressed={active.includes(action)}
          className={active.includes(action) ? 'bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-900/70 dark:text-blue-100' : 'text-slate-600 hover:bg-blue-100/60 hover:text-blue-800 dark:text-slate-300'}
          title={label} aria-label={label} disabled={readOnly} onMouseDown={event => event.preventDefault()}
          onClick={() => { setLinkOpen(false); command(action, action === 'formatBlock' ? (active.includes(action) ? 'p' : 'blockquote') : undefined) }}>
          <Icon className="size-4" aria-hidden="true" />
        </Button>)}
        <Button type="button" size="sm" variant="ghost" aria-label="插入链接"
          className={linkOpen ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/70 dark:text-blue-100' : 'text-slate-600 hover:bg-blue-100/60 hover:text-blue-800 dark:text-slate-300'}
          aria-expanded={linkOpen && !readOnly} aria-controls={id + '-link'} title="插入链接（Ctrl / ⌘ + K）" disabled={readOnly}
          onMouseDown={event => event.preventDefault()} onClick={toggleLink}>
          <Link2 className="size-4" aria-hidden="true" /><ChevronDown className="size-3" aria-hidden="true" />
        </Button>
        <Button type="button" size="icon-sm" variant="ghost" title="清除格式" aria-label="清除格式" disabled={readOnly}
          className="text-slate-600 hover:bg-blue-100/60 hover:text-blue-800 dark:text-slate-300"
          onMouseDown={event => event.preventDefault()} onClick={() => { setLinkOpen(false); command('removeFormat') }}>
          <RemoveFormatting className="size-4" aria-hidden="true" />
        </Button>
        <div role="group" aria-label="编辑历史" className="ml-auto flex items-center">
          <Button type="button" variant="ghost" size="icon-sm" title="撤销" aria-label="撤销" disabled={readOnly}
            onMouseDown={event => event.preventDefault()} onClick={() => { setLinkOpen(false); command('undo') }}><Undo2 aria-hidden="true" /></Button>
          <Button type="button" variant="ghost" size="icon-sm" title="重做" aria-label="重做" disabled={readOnly}
            onMouseDown={event => event.preventDefault()} onClick={() => { setLinkOpen(false); command('redo') }}><Redo2 aria-hidden="true" /></Button>
        </div>
      </div>
      {linkOpen && !readOnly && <div id={id + '-link'} className="flex items-center gap-1 border-b px-2 py-1.5">
        <Input ref={linkInput} type="text" inputMode="url" value={link} aria-label="链接地址" placeholder="https://"
          onChange={event => setLink(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); applyLink() } }} />
        <Button type="button" variant="outline" size="icon-sm" aria-label="应用链接" title="应用链接" onClick={applyLink}><Check aria-hidden="true" /></Button>
        {hasActiveLink && <Button type="button" variant="outline" size="icon-sm" aria-label="移除链接" title="移除链接" onClick={removeLink}><Unlink aria-hidden="true" /></Button>}
        <Button type="button" variant="ghost" size="icon-sm" aria-label="取消插入链接" title="取消" onClick={closeLink}><X aria-hidden="true" /></Button>
      </div>}
      <div ref={host} id={id} role="textbox" aria-labelledby={id + '-label'} aria-readonly={readOnly} aria-multiline="true"
        aria-placeholder={placeholder} data-empty={!text} contentEditable={!readOnly} suppressContentEditableWarning spellCheck
        className="relative max-h-80 min-h-36 overflow-y-auto whitespace-pre-wrap break-words px-3 py-2.5 text-sm leading-relaxed outline-none [overflow-wrap:anywhere] data-[empty=true]:before:pointer-events-none data-[empty=true]:before:absolute data-[empty=true]:before:text-muted-foreground data-[empty=true]:before:content-[attr(aria-placeholder)] [&_a]:text-primary [&_a]:underline [&_blockquote]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-muted-foreground/50 [&_blockquote]:pl-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
        onInput={event => publish((event.nativeEvent as InputEvent).inputType)} onBlur={remember} onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault() }}
        onKeyDown={event => {
          if (readOnly || (!event.ctrlKey && !event.metaKey) || event.altKey || event.shiftKey) return
          if (event.key === 'Enter' && onSubmitShortcut) {
            event.preventDefault()
            onSubmitShortcut()
            return
          }
          const action = { b: 'bold', i: 'italic', u: 'underline', k: 'link' }[event.key.toLowerCase()]
          if (action) { event.preventDefault(); if (action === 'link') toggleLink(); else command(action) }
        }}
        onPaste={event => { event.preventDefault(); paste(event.clipboardData) }}
        onDragOver={event => {
          event.preventDefault()
          if (!readOnly && event.dataTransfer.types.includes('Files')) setDraggingFiles(true)
        }}
        onDragLeave={() => setDraggingFiles(false)}
        onDrop={event => {
          event.preventDefault()
          setDraggingFiles(false)
          if (readOnly) return
          const droppedFiles = Array.from(event.dataTransfer.files || [])
          if (droppedFiles.length && onDropFiles) {
            setError('')
            onDropFiles(droppedFiles)
          } else {
            setError('请粘贴文字，或通过「添加附件」附上文件。')
          }
        }}
      />
      {error && <p role="alert" className="border-t px-3 py-2 text-xs text-destructive">{error}</p>}
    </div>
  )
}

