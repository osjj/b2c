'use client'

import { useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type Ref } from 'react'
import { z } from 'zod'
import { FileText, Loader2, PanelRight, Paperclip, RefreshCw, Reply, Send, Signature, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { MailboxReplyEditor, type ReplyEditorHandle } from './mailbox-reply-editor'
import { restoredReplyContent } from './mailbox-reply-document'
import { mailboxMessageSchema, type MailboxMessage } from '@/lib/mailbox/types'
import { buildReplyBodies } from '@/lib/mailbox/reply-body'
import { formatProviderValidationIssue } from '@/lib/mailbox/provider-diagnostics'
import { MailboxRequestError, formatMailboxAddress, formatMailboxDate, formatMailboxSize, mailboxAttemptSchema, mailboxErrorMessage, mailboxFailedAttemptNotice, mailboxReplyDraftSchema, mailboxRequest, replyRecipients } from './mailbox-client'
import { canApplyMailboxAttempt, subscribeMailboxDraft, writeMailboxDraft } from './mailbox-draft-cache'
import { MailboxRichFrame, MailboxRichLoading, useMailboxRichContent } from './mailbox-rich-content'

const REPLY_QUICK_SNIPPETS = [
  {
    id: 'quote-progress',
    label: '报价处理中',
    html: '<p>Thank you for your inquiry.</p><p>We have received your request and are reviewing the specifications and attached details. Our sales team will send you a formal quotation with MOQ, pricing, and lead time as soon as possible.</p>',
  },
  {
    id: 'confirm-details',
    label: '确认采购需求',
    html: '<p>Thank you for reaching out to LAIFAPPE Safety Equipment.</p><p>To prepare an accurate quotation, could you please confirm:</p><ol><li>Product items or standards/certifications required</li><li>Estimated quantity and size breakdown</li><li>Destination country / port and target delivery timeline</li></ol>',
  },
  {
    id: 'send-catalogue',
    label: '附产品目录',
    html: '<p>Please find our latest PPE product catalogue here for your reference: <a href="https://shop.laifappe.com/LAIFA_PPE_catalog.pdf">https://shop.laifappe.com/LAIFA_PPE_catalog.pdf</a></p><p>Let us know which items interest you and we will share factory pricing and sample options.</p>',
  },
  {
    id: 'sample-leadtime',
    label: '样品与交期',
    html: '<p>We can arrange pre-production samples for quality verification before bulk production. Please share your shipping address and courier account (or let us quote express freight), and we will confirm the exact sample dispatch date.</p>',
  },
] as const

const LAIFAPPE_REPLY_SIGNATURE_HTML =
  '<p>Best regards,<br><strong>LAIFAPPE Sales Team</strong><br>LAIFAPPE Safety Equipment Co., Ltd.<br>Website: <a href="https://laifappe.com/">https://laifappe.com/</a><br>Email: <a href="mailto:sales@laifappe.com">sales@laifappe.com</a><br>WhatsApp: <a href="https://wa.me/8618029309938">+86 180 2930 9938</a></p>'

type SavedDraft = z.infer<typeof mailboxReplyDraftSchema>
export type MailboxReplyDraft = SavedDraft & { attachments: File[]; missingAttachments: boolean }
export type MailboxDraftCache = Map<string, MailboxReplyDraft>

interface MailboxReplyFormProps {
  ref?: Ref<MailboxReplyFormHandle>
  parent: MailboxMessage
  initialMode: 'reply' | 'replyAll'
  ownAddresses: string[]
  defaultSender: string
  smtpConfigured: boolean
  cache: MailboxDraftCache
  onSent: (message: MailboxMessage) => void
  onClose?: () => void
}

export interface MailboxReplyFormHandle {
  selectMode: (mode: 'reply' | 'replyAll') => void
  focusBody: () => void
}

const replySchema = z.object({ message: mailboxMessageSchema, requestId: z.string().optional() })
const storageKey = (parentId: string) => `admin-mailbox-reply:${parentId}`

function saveDraft(draft: MailboxReplyDraft) {
  const { attachments, missingAttachments, ...saved } = draft
  sessionStorage.setItem(storageKey(draft.parentId), JSON.stringify({
    ...saved,
    attachmentNames: missingAttachments ? draft.attachmentNames : attachments.map((file) => file.name),
  }))
}

function initialDraft(props: MailboxReplyFormProps): MailboxReplyDraft {
  const cached = props.cache.get(props.parent.id)
  if (cached) return cached
  try {
    const parsed = mailboxReplyDraftSchema.safeParse(JSON.parse(sessionStorage.getItem(storageKey(props.parent.id)) || 'null'))
    if (parsed.success && parsed.data.parentId === props.parent.id) {
      const draft: MailboxReplyDraft = {
        ...parsed.data, threadKey: props.parent.threadKey, ...restoredReplyContent(parsed.data), attachments: [], missingAttachments: parsed.data.attachmentNames.length > 0,
        status: parsed.data.status === 'sending' ? 'unknown' : parsed.data.status,
      }
      props.cache.set(props.parent.id, draft)
      return draft
    }
  } catch { /* A disabled browser store is reported before any sending. */ }
  const draft: MailboxReplyDraft = {
    parentId: props.parent.id, threadKey: props.parent.threadKey, mode: props.initialMode,
    ...replyRecipients(props.parent, props.ownAddresses, props.initialMode),
    text: '', includeQuote: true, requestKey: crypto.randomUUID(), status: 'draft', notice: '',
    attachmentNames: [], attachments: [], missingAttachments: false,
  }
  props.cache.set(props.parent.id, draft)
  return draft
}

export function MailboxReplyForm(props: MailboxReplyFormProps) {
  const { parent, ownAddresses, defaultSender, smtpConfigured, cache, onSent, onClose, ref } = props
  const [initialSnapshot] = useState(() => initialDraft(props))
  const draft = useSyncExternalStore(
    (listener) => subscribeMailboxDraft(cache, parent.id, listener),
    () => cache.get(parent.id) || initialSnapshot,
    () => initialSnapshot,
  )
  const [storageError, setStorageError] = useState('')
  const [checking, setChecking] = useState(false)
  const [sendingHere, setSendingHere] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [showReference, setShowReference] = useState(false)
  const [showCc, setShowCc] = useState(Boolean(initialSnapshot.cc))
  const quotedContent = useMailboxRichContent(parent.id, previewOpen && draft.includeQuote)
  const previewPending = draft.includeQuote && (quotedContent.loading || !!quotedContent.error)
  const previewHtml = useMemo(() => {
    if (!previewOpen || previewPending) return ''
    return buildReplyBodies({ text: draft.text.trim(), html: draft.html, includeQuote: draft.includeQuote }, parent, { quotedHtml: quotedContent.data?.html }).htmlBody
  }, [previewOpen, previewPending, draft.text, draft.html, draft.includeQuote, parent, quotedContent.data?.html])
  const requestBusy = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<ReplyEditorHandle>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const blocked = draft.status !== 'draft'
  const pending = draft.status === 'sending'
  const id = `reply-${parent.id}`

  function update(next: MailboxReplyDraft) {
    writeMailboxDraft(cache, parent.id, next)
    try { saveDraft(next); setStorageError('') } catch {
      setStorageError('浏览器无法保存此草稿。请允许此网站使用会话存储后再发送；附件刷新后需重新选择。')
    }
  }

  function updateAttempt(next: MailboxReplyDraft) {
    if (!canApplyMailboxAttempt(cache.get(parent.id), next)) return
    update(next)
  }

  function changeMode(mode: 'reply' | 'replyAll') {
    update({ ...draft, mode, ...replyRecipients(parent, ownAddresses, mode), notice: '' })
  }

  useImperativeHandle(ref, () => ({
    selectMode(mode) {
      if (!blocked && draft.mode !== mode) changeMode(mode)
    },
    focusBody() {
      const target = blocked ? headingRef.current : bodyRef.current
      target?.focus()
    },
  }))

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (requestBusy.current || blocked || !draft.text.trim() || !draft.to.trim()) return
    if (draft.missingAttachments) return
    const sending: MailboxReplyDraft = { ...draft, status: 'sending', notice: '', errorCode: undefined, providerRequestId: undefined, diagnostics: undefined }
    // Persist the same request key before the request leaves the browser. An uncertain
    // network result never creates another key or repeats the send automatically.
    try { saveDraft(sending) } catch {
      setStorageError('无法保存发送标识，发送已停止。请允许此网站使用会话存储后重试。')
      return
    }
    requestBusy.current = true
    setSendingHere(true)
    update(sending)
    const formData = new FormData()
    formData.set('parentId', parent.id)
    formData.set('mode', draft.mode)
    formData.set('to', draft.to)
    formData.set('cc', draft.cc)
    formData.set('text', draft.text)
    if (draft.html) formData.set('html', draft.html)
    formData.set('includeQuote', String(draft.includeQuote))
    formData.set('requestKey', draft.requestKey)
    draft.attachments.forEach((file) => formData.append('attachments', file))
    try {
      const result = await mailboxRequest('/api/admin/mailbox/reply', replySchema, { method: 'POST', body: formData, signal: AbortSignal.timeout(120000) })
      updateAttempt({ ...sending, status: 'sent', notice: '邮件服务已接受回复，已加入当前会话。', providerRequestId: result.requestId, attachments: [], attachmentNames: [] })
      onSent(result.message)
    } catch (error) {
      const definitelyFailed = error instanceof MailboxRequestError &&
        (error.code === 'PROVIDER_REJECTED' || error.code === 'SEND_ALREADY_FAILED')
      const inputError = error instanceof MailboxRequestError && error.status !== undefined &&
        [400, 401, 403, 404, 413, 422].includes(error.status)
      updateAttempt({
        ...sending,
        status: definitelyFailed ? 'failed' : inputError ? 'draft' : 'unknown',
        errorCode: error instanceof MailboxRequestError ? error.code : undefined,
        providerRequestId: error instanceof MailboxRequestError ? error.requestId : undefined,
        diagnostics: definitelyFailed && error instanceof MailboxRequestError ? error.diagnostics : undefined,
        notice: inputError || definitelyFailed ? mailboxErrorMessage(error) : '发送结果尚未确认。为避免重复发送，此草稿已锁定；请查询发送状态并核对邮件服务记录。',
      })
    } finally { requestBusy.current = false; setSendingHere(false) }
  }

  async function checkStatus() {
    if (checking || requestBusy.current) return
    setChecking(true)
    try {
      const result = await mailboxRequest(`/api/admin/mailbox/reply?requestKey=${encodeURIComponent(draft.requestKey)}`, mailboxAttemptSchema)
      const attemptMetadata = {
        providerRequestId: result.requestId || draft.providerRequestId,
        errorCode: result.errorCode,
        diagnostics: result.status === 'FAILED' ? result.diagnostics : undefined,
      }
      if (result.status === 'SENT' && result.message) {
        updateAttempt({ ...draft, ...attemptMetadata, status: 'sent', notice: '已确认：邮件服务已接受回复，已加入当前会话。', attachments: [], attachmentNames: [], missingAttachments: false })
        onSent(result.message)
      } else if (result.status === 'FAILED') {
        updateAttempt({ ...draft, ...attemptMetadata, status: 'failed', notice: mailboxFailedAttemptNotice(result) })
      } else {
        updateAttempt({ ...draft, ...attemptMetadata, status: 'unknown', notice: result.status === 'PENDING' ? '服务器仍在处理，请稍后再次查询。请勿通过其他入口重复发送。' : '仍无法确认是否已发送。请核对邮件服务记录后处理，当前草稿保持锁定。' })
      }
    } catch (error) {
      updateAttempt({ ...draft, notice: `${mailboxErrorMessage(error)} 当前发送锁定状态保持不变。` })
    } finally { setChecking(false) }
  }

  function appendFiles(files: File[]) {
    if (!files.length || blocked) return
    const attachments = [...draft.attachments, ...files]
    if (attachments.length > 5 || attachments.reduce((sum, file) => sum + file.size, 0) > 25 * 1024 * 1024) {
      update({ ...draft, notice: '最多 5 个附件，总大小不能超过 25 MB。此次选择未添加。' })
      return
    }
    update({ ...draft, attachments, attachmentNames: attachments.map((file) => file.name), missingAttachments: false, notice: '' })
  }

  function addFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    appendFiles(files)
  }

  const canSubmit = !pending && smtpConfigured && Boolean(parent.messageId) && !draft.missingAttachments && Boolean(draft.text.trim()) && Boolean(draft.to.trim())

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose?.() }}>
      <DialogContent showCloseButton={false} className={`flex max-h-[94dvh] flex-col gap-0 overflow-hidden p-0 transition-[max-width] ${showReference ? 'max-w-[min(68rem,calc(100%-1rem))]' : 'max-w-[min(48rem,calc(100%-1rem))]'}`}
        onOpenAutoFocus={event => { event.preventDefault(); if (blocked) headingRef.current?.focus(); else bodyRef.current?.focus() }}
        onCloseAutoFocus={event => event.preventDefault()}
        onEscapeKeyDown={event => { if (bodyRef.current?.closeLink()) event.preventDefault() }}>
        <form ref={formRef} id="mailbox-reply" onSubmit={submit} className="flex min-h-0 flex-col [@media(max-height:24rem)]:block [@media(max-height:24rem)]:overflow-y-auto">
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 via-slate-50/50 to-white px-4 py-3 dark:border-border dark:from-sky-950/35 dark:via-slate-900/50 dark:to-card sm:px-5">
            <div className="min-w-0">
              <DialogTitle ref={headingRef} tabIndex={-1} className="flex items-center gap-2 text-base font-semibold text-slate-900 outline-none dark:text-slate-50">
                <span className="flex size-6 items-center justify-center rounded-md bg-sky-100 text-sky-700 dark:bg-sky-900/70 dark:text-sky-300"><Reply className="size-3.5" aria-hidden="true" /></span>回复原邮件
              </DialogTitle>
              <DialogDescription title={parent.subject} className="mt-1 line-clamp-2 text-xs text-slate-500 [overflow-wrap:anywhere] dark:text-slate-400">
                {parent.subject || '（无主题）'} · {formatMailboxDate(parent.sentAt)}
              </DialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Button type="button" variant="outline" size="sm" aria-pressed={showReference} onClick={() => setShowReference(value => !value)}
                className={showReference ? 'border-sky-300 bg-sky-100/90 text-sky-800 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-900/60 dark:text-sky-100' : 'border-sky-200/80 bg-white text-slate-700 hover:bg-sky-50 hover:text-sky-700 dark:border-sky-900 dark:bg-card dark:text-slate-200'}>
                <PanelRight className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{showReference ? '收起原文' : '对照原邮件'}</span>
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} aria-label="关闭回复编辑器" title="关闭回复编辑器"><X aria-hidden="true" /></Button>
            </div>
          </div>
          <div className={`min-h-0 flex-1 overflow-hidden ${showReference ? 'grid md:grid-cols-[minmax(0,1fr)_minmax(18rem,38%)]' : 'flex flex-col'}`}>
            <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              <fieldset disabled={blocked} className="min-w-0 space-y-3 disabled:opacity-70">
                <legend className="sr-only">编辑回复内容</legend>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <p className="min-w-0 text-xs text-muted-foreground [overflow-wrap:anywhere]">发件人 <span className="ml-1 font-medium text-foreground">{defaultSender}</span></p>
                  <div role="group" aria-label="回复方式" title="切换模式会按原邮件重置收件人和抄送。" className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs"><input type="radio" name={`${id}-mode`} checked={draft.mode === 'reply'} onChange={() => changeMode('reply')} />回复</label>
                    <label className="flex items-center gap-1.5 text-xs"><input type="radio" name={`${id}-mode`} checked={draft.mode === 'replyAll'} onChange={() => changeMode('replyAll')} />回复全部</label>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`${id}-to`}>收件人</Label>
                    {!showCc && !draft.cc && <Button type="button" size="sm" variant="link" className="h-7 px-1 text-xs" onClick={() => setShowCc(true)}>添加抄送</Button>}
                  </div>
                  <Input id={`${id}-to`} value={draft.to} onChange={(event) => update({ ...draft, to: event.target.value })} required maxLength={5000} placeholder="name@example.com, another@example.com" aria-describedby={`${id}-address-help`} />
                  <p id={`${id}-address-help`} className="text-xs text-muted-foreground">多个邮箱用逗号分隔。切换回复方式会重新填写收件人和抄送。</p>
                </div>
                {(showCc || draft.cc) && <div className="space-y-1.5"><Label htmlFor={`${id}-cc`}>抄送</Label><Input id={`${id}-cc`} value={draft.cc} onChange={(event) => { setShowCc(true); update({ ...draft, cc: event.target.value }) }} maxLength={5000} placeholder="可选" /></div>}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label id={`${id}-text-label`} htmlFor={`${id}-text`}>本次回复正文</Label>
                    <div className="flex flex-wrap items-center gap-1">
                      <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-sky-700 hover:bg-sky-50 hover:text-sky-800 dark:text-sky-300 dark:hover:bg-sky-950/50"
                        onClick={() => bodyRef.current?.insertHtml(LAIFAPPE_REPLY_SIGNATURE_HTML, 'append')}>
                        <Signature className="size-3.5" aria-hidden="true" />插入签名
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500"><FileText className="size-3 text-sky-500" aria-hidden="true" />快捷话术</span>
                    {REPLY_QUICK_SNIPPETS.map((snippet) => (
                      <Button key={snippet.id} type="button" variant="outline" size="sm" className="h-7 border-sky-200/80 bg-sky-50/40 px-2 text-xs text-sky-800 hover:border-sky-300 hover:bg-sky-100/70 dark:border-sky-900 dark:bg-sky-950/35 dark:text-sky-200"
                        onClick={() => bodyRef.current?.insertHtml(snippet.html, 'cursor')}>
                        {snippet.label}
                      </Button>
                    ))}
                  </div>
                  <MailboxReplyEditor id={`${id}-text`} ref={bodyRef} text={draft.text} html={draft.html} readOnly={blocked}
                    onChange={content => update({ ...draft, ...content })}
                    onDropFiles={appendFiles}
                    onSubmitShortcut={() => { if (canSubmit) formRef.current?.requestSubmit() }} />
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.includeQuote} onChange={(event) => update({ ...draft, includeQuote: event.target.checked })} />在回复下方引用原邮件正文</label>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}><Paperclip aria-hidden="true" />添加附件</Button>
                    <input ref={fileInput} id={`${id}-files`} type="file" hidden multiple aria-label="选择回复附件" onChange={addFiles} />
                    <span className="text-xs text-muted-foreground">最多 5 个，共 25 MB（支持拖拽到正文框上传）</span>
                  </div>
                  {draft.attachments.length > 0 && <p className="text-xs text-muted-foreground">如含较大附件，建议合计控制在约 18 MB 以内，给邮件编码留出空间。</p>}
                  {draft.attachments.length > 0 && <ul className="space-y-1">{draft.attachments.map((file, index) => <li key={`${file.name}-${index}`} className="flex items-center gap-2 text-xs"><Paperclip className="size-3 shrink-0" aria-hidden="true" /><span className="min-w-0 truncate">{file.name}</span><span className="shrink-0 text-muted-foreground">{formatMailboxSize(file.size)}</span><Button type="button" size="icon-sm" variant="ghost" aria-label={`移除附件 ${file.name}`} onClick={() => { const attachments = draft.attachments.filter((_, fileIndex) => fileIndex !== index); update({ ...draft, attachments, attachmentNames: attachments.map((item) => item.name) }) }}><X className="size-3" /></Button></li>)}</ul>}
                  {draft.missingAttachments && <div role="alert" className="rounded-md border border-amber-300 bg-amber-50/60 p-3 text-xs dark:border-amber-800 dark:bg-amber-950/50"><p>刷新前选择的附件需要重新添加：{draft.attachmentNames.join('、')}</p><Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => update({ ...draft, missingAttachments: false, attachmentNames: [] })}>确认不再附加这些文件</Button></div>}
                </div>
              </fieldset>
              {draft.status !== 'sent' && <details className="rounded-md border p-3" onToggle={(event) => setPreviewOpen(event.currentTarget.open)}>
                <summary className="cursor-pointer text-sm font-medium">预览发送后的邮件排版</summary>
                <p className="mt-2 text-xs text-muted-foreground">正文和引用按下方排版发送，附件单独附加。不同邮箱的字体和间距可能略有差异。</p>
                {previewOpen && (previewPending ? <MailboxRichLoading error={quotedContent.error} onRetry={quotedContent.retry} /> : <>
                  <MailboxRichFrame key={`${parent.id}:${draft.includeQuote}`} html={previewHtml} hasRemoteImages={draft.includeQuote && !!quotedContent.data?.hasRemoteImages} omittedImages={draft.includeQuote ? quotedContent.data?.omittedImages : 0} title="邮件正文排版预览" />
                </>)}
              </details>}
              {storageError && <p role="alert" className="text-sm text-destructive">{storageError}</p>}
              {draft.notice && <p role={draft.status === 'sent' ? 'status' : 'alert'} className={`rounded-md border p-3 text-sm ${draft.status === 'sent' ? 'border-green-300 bg-green-50 text-green-900 dark:border-green-800 dark:bg-green-950/60 dark:text-green-200' : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'}`}>{draft.notice}</p>}
              {draft.status !== 'draft' && <details open={draft.status === 'failed'} className="rounded-md border p-3 text-xs text-muted-foreground">
                <summary className="cursor-pointer">发送诊断信息</summary>
                <dl className="mt-2 grid min-w-0 gap-1">
                  <dt>本次发送编号</dt><dd className="break-all font-mono">{draft.requestKey}</dd>
                  {draft.providerRequestId && <><dt className="mt-1">邮件服务请求编号</dt><dd className="break-all font-mono">{draft.providerRequestId}</dd></>}
                  {draft.errorCode && <><dt className="mt-1">错误代码</dt><dd className="break-all font-mono">{draft.errorCode}</dd></>}
                  {draft.diagnostics && <><dt className="mt-1">SMTP2GO HTTP 状态</dt><dd className="font-mono">{draft.diagnostics.httpStatus}</dd></>}
                </dl>
                {draft.status === 'failed' && (draft.diagnostics?.validationErrors.length ? <div className="mt-3">
                  <p className="font-medium text-foreground">参数校验详情</p>
                  <ul className="mt-2 space-y-2">{draft.diagnostics.validationErrors.map((issue, index) => <li key={`${issue.field}-${index}`} className="break-words [overflow-wrap:anywhere]">
                    <code className="font-mono text-foreground">{issue.field}</code><span>：{formatProviderValidationIssue(issue)}</span>
                  </li>)}</ul>
                </div> : <p className="mt-3">此次失败未保存参数明细，无法从此记录确定具体参数。</p>)}
              </details>}
              {!smtpConfigured && <p role="alert" className="text-sm text-destructive">发信服务尚未配置，当前可以阅读和保存草稿。</p>}
            </div>
            {showReference && (
              <aside aria-label="原邮件参考内容" className="min-h-0 overflow-y-auto border-t bg-muted/25 px-4 py-4 md:border-l md:border-t-0">
                <div className="space-y-3">
                  <div className="space-y-1 border-b pb-3">
                    <p className="text-xs font-semibold text-foreground">原邮件参考（可直接选中复制）</p>
                    <p className="break-all text-xs text-muted-foreground">发件人：{formatMailboxAddress(parent.from)}</p>
                    <p className="text-xs text-muted-foreground">时间：{formatMailboxDate(parent.sentAt)}（北京时间）</p>
                    {parent.attachments.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        原附件：{parent.attachments.map(item => item.filename).join('、')}
                      </p>
                    )}
                  </div>
                  <div dir="auto" className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground/90 [overflow-wrap:anywhere]">
                    {parent.textBody.trim() || '原邮件无纯文本正文，可在左侧展开「预览发送后的邮件排版」查看原样式。'}
                  </div>
                </div>
              </aside>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-sky-100 bg-slate-50/70 px-4 py-3 dark:border-border dark:bg-card sm:px-5">
            {draft.status === 'draft' || pending ? <Button type="submit" disabled={!canSubmit} className="bg-sky-600 text-white shadow-xs hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400">{pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}{pending ? '正在发送…' : '发送回复'}</Button> : null}
            {(draft.status === 'unknown' || draft.status === 'failed' || pending) && <Button type="button" variant="outline" disabled={checking || sendingHere} onClick={() => void checkStatus()}><RefreshCw className={checking ? 'animate-spin' : ''} aria-hidden="true" />{checking ? '查询中…' : draft.status === 'failed' ? '查询失败原因' : '查询发送状态'}</Button>}
            {draft.status === 'failed' && <Button type="button" variant="outline" disabled={checking} onClick={() => update({ ...draft, status: 'draft', requestKey: crypto.randomUUID(), notice: '', errorCode: undefined, providerRequestId: undefined, diagnostics: undefined })}>保留草稿，新建发送尝试</Button>}
            {draft.status === 'sent' && <>
              <Button type="button" onClick={onClose} className="bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400">完成并关闭</Button>
              <Button type="button" variant="outline" onClick={() => update({ ...draft, text: '', html: undefined, status: 'draft', requestKey: crypto.randomUUID(), notice: '', errorCode: undefined, providerRequestId: undefined, diagnostics: undefined, attachments: [], attachmentNames: [], missingAttachments: false })}>撰写另一封回复</Button>
            </>}
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">Ctrl / ⌘ + Enter 发送 · 草稿保存在当前浏览器会话。</p>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
