'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, FileText, Loader2, Paperclip, PenLine, Search, Send, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRouter } from 'next/navigation'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import type { AdminEmailHistoryItem, AdminEmailRecipientCheckItem } from '@/lib/admin-email-store'
import { editorJsToEmailContent } from '@/lib/email-content'
import { normalizeReplyLink } from '@/lib/mailbox/reply-body'
import { MAIL_BRAND_NAME, MAIL_SIGNATURE_HTML, MAIL_SIGNATURE_LOGO, signaturePartAttributes } from '@/lib/mailbox/signature'
import { MailboxComposeDialog, MailboxComposeFooter } from './mailbox-compose-dialog'
import { MailboxBodyEditor, type MailboxBodyEditorHandle } from './mailbox-body-editor'
import { plainReplyFragment, readReplyContent, safeReplyFragment, type ReplyContent } from './mailbox-reply-document'

type SendAdminEmailState = {
  success?: boolean
  message?: string
  requestId?: string
  error?: string
  errors?: Record<string, string[]>
}

type ReplyTemplateKind = 'quotationProgress' | 'facebookInquiry' | 'facebookInquiryNoCatalogue'

type ReplyEmailTemplate = {
  subject: string
  paragraphs: string[]
  greeting?: string
  catalogueUrl?: string
}

type RecipientHistoryCheckResponse = {
  success?: boolean
  reason?: string
  error?: string
  errors?: Record<string, string[]>
  results?: AdminEmailRecipientCheckItem[]
  summary?: {
    total: number
    sentBefore: number
    newRecipients: number
  }
}

interface EmailSendFormProps {
  open: boolean
  defaultSender: string
  smtpConfigured: boolean
  onClose: () => void
}

export interface EmailSendFormRef {
  hasDraft: () => boolean
  useTemplate: (template: AdminEmailHistoryItem) => void
}

const initialState: SendAdminEmailState = {}
const composeBodyStyle = 'font-family:Arial,Helvetica,sans-serif;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;'
const MAX_ATTACHMENT_COUNT = 5
const MAX_ATTACHMENT_TOTAL_BYTES = 25 * 1024 * 1024
const DEFAULT_EMAIL_TEMPLATE_SUBJECT = `PPE Supply Proposal and Quotation Support from ${MAIL_BRAND_NAME}`
const REPLY_EMAIL_TEMPLATES: Record<ReplyTemplateKind, ReplyEmailTemplate> = {
  quotationProgress: {
    subject: 'Your Inquiry – Quotation in Progress',
    paragraphs: [
      'Thank you for your inquiry.',
      'We have received your request and will check the attached documents and details accordingly. We will verify the product information and provide you with a quote as soon as possible.',
    ],
  },
  facebookInquiry: {
    subject: `Thank You for Your Inquiry – ${MAIL_BRAND_NAME}`,
    paragraphs: [
      'Thank you for your inquiry through our Facebook form.',
      'We have received your contact information and are happy to support your PPE purchasing needs. Could you please let us know which products you are looking for, the estimated quantity, delivery country, and whether you need any specific standards or certifications?',
      'We can supply safety shoes, gloves, helmets, reflective vests, uniforms, workwear, masks, and other safety products.',
      'Once we receive your detailed requirements, we will provide you with a suitable quotation and delivery information.',
    ],
    catalogueUrl: 'https://shop.laifappe.com/LAIFA_PPE_catalog.pdf',
  },
  facebookInquiryNoCatalogue: {
    subject: `Thank You for Your Inquiry – ${MAIL_BRAND_NAME}`,
    greeting: 'Hi [Customer Name],',
    paragraphs: [
      'Thank you for your request.',
      `This is ${MAIL_BRAND_NAME}. We supply bulk PPE products including safety gloves, safety shoes, helmets and workwear.`,
      'Could you please confirm:<br>1. Which PPE products do you need?<br>2. Estimated quantity?<br>3. Destination country?<br>4. Are you buying for distribution, company use, or a project?',
      'After we receive the details, we can send MOQ, factory pricing and lead time.',
    ],
  },
}

const RECIPIENT_HISTORY_SOURCE_LABELS = {
  manual: '主动发信',
  reply: '会话回复',
  synced: '同步发件',
} as const

export const EmailSendForm = forwardRef<EmailSendFormRef, EmailSendFormProps>(function EmailSendForm(
  { open, defaultSender, smtpConfigured, onClose },
  ref
) {
  const [sender, setSender] = useState(defaultSender)
  const [recipients, setRecipients] = useState('')
  const [cc, setCc] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState<ReplyContent>({ text: '' })
  const [templateNotice, setTemplateNotice] = useState('')
  const [attachments, setAttachments] = useState<File[]>([])
  const [recipientHistory, setRecipientHistory] = useState<RecipientHistoryCheckResponse | null>(null)
  const [checkingRecipients, setCheckingRecipients] = useState(false)
  const bodyRef = useRef<MailboxBodyEditorHandle>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const recipientRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [state, setState] = useState<SendAdminEmailState>(initialState)
  const [pending, setPending] = useState(false)
  const sendInProgress = useRef(false)
  const recipientCheckVersion = useRef(0)

  useImperativeHandle(ref, () => ({
    hasDraft: () => Boolean(sender !== defaultSender || recipients.trim() || cc.trim() || subject.trim() || body.text.trim() || attachments.length),
    useTemplate(template) {
      recipientCheckVersion.current++
      setCheckingRecipients(false)
      setSender(template.sender || defaultSender)
      setRecipients(template.recipients.join(', '))
      setCc(template.cc.join(', '))
      setRecipientHistory(null)
      setSubject(template.subject)
      setAttachments([])
      setState(initialState)

      const { content, notice } = importHistoryBody(template)
      setBody(content)
      setTemplateNotice(notice)

      toast.success('已将记录复制到写信草稿，请核对收件人和抄送。历史附件请重新添加。')
    },
  }))

  const appendFiles = (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) {
      return
    }

    setAttachments((currentAttachments) => {
      const nextAttachments = [...currentAttachments, ...selectedFiles].slice(0, MAX_ATTACHMENT_COUNT)
      const totalSize = nextAttachments.reduce((sum, file) => sum + file.size, 0)

      if (currentAttachments.length + selectedFiles.length > MAX_ATTACHMENT_COUNT) {
        toast.error(`每封邮件最多可附加 ${MAX_ATTACHMENT_COUNT} 个文件。`)
      }

      if (totalSize > MAX_ATTACHMENT_TOTAL_BYTES) {
        toast.error(`附件总大小不能超过 ${formatAttachmentSize(MAX_ATTACHMENT_TOTAL_BYTES)}。`)
        return currentAttachments
      }

      return nextAttachments
    })

  }

  const removeAttachment = (index: number) => {
    setAttachments((currentAttachments) => currentAttachments.filter((_, attachmentIndex) => attachmentIndex !== index))
  }

  const handleRecipientsChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    recipientCheckVersion.current++
    setCheckingRecipients(false)
    setRecipients(event.target.value)
    setRecipientHistory(null)
  }

  const handleCheckRecipientHistory = async () => {
    if (!recipients.trim()) {
      toast.error('请先填写收件人邮箱。')
      return
    }

    const version = ++recipientCheckVersion.current
    setCheckingRecipients(true)
    setRecipientHistory(null)

    try {
      const response = await fetch('/api/admin/email/check-history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ recipients }),
      })
      const result = (await response.json().catch(() => null)) as RecipientHistoryCheckResponse | null

      if (version !== recipientCheckVersion.current) return
      if (!response.ok || !result?.success) {
        const fieldError = getFirstFieldError(result?.errors)
        toast.error(fieldError || result?.error || result?.reason || '查询发送记录失败。')
        return
      }

      setRecipientHistory(result)

      if ((result.summary?.sentBefore ?? 0) > 0) {
        toast.success(`其中 ${result.summary?.sentBefore} 位收件人已有发送记录。`)
      } else {
        toast.success('这些收件人暂无发信记录（含主动发信、会话回复与同步发件）。')
      }
    } catch (error) {
      if (version === recipientCheckVersion.current) toast.error(error instanceof Error ? error.message : '查询发送记录失败。')
    } finally {
      if (version === recipientCheckVersion.current) setCheckingRecipients(false)
    }
  }

  const applyBuiltInTemplate = (kind: 'proposal' | ReplyTemplateKind) => {
    const template = kind === 'proposal' ? null : REPLY_EMAIL_TEMPLATES[kind]
    setSender((currentSender) => currentSender.trim() || defaultSender)
    setSubject((currentSubject) => template ? template.subject : currentSubject.trim() || DEFAULT_EMAIL_TEMPLATE_SUBJECT)
    setBody(readReplyContent(safeReplyFragment(templateBodyHtml(template))))
    setTemplateNotice('')
    setState(initialState)
    requestAnimationFrame(() => bodyRef.current?.focus())
    toast.success('已插入邮件模板。')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (sendInProgress.current || !smtpConfigured) return
    if (!body.text.trim()) {
      setState({ errors: { htmlContent: ['请输入邮件正文。'] } })
      bodyRef.current?.focus()
      return
    }
    sendInProgress.current = true
    const formData = new FormData(event.currentTarget)
    setPending(true)
    setState(initialState)
    try {
      const html = body.html || readReplyContent(plainReplyFragment(body.text)).html
      formData.set('messageMode', 'html')
      formData.set('htmlContent', `<div style="${composeBodyStyle}">${html}</div>`)
      attachments.forEach((attachment) => formData.append('attachments', attachment))
      await submitEmail(formData)
    } catch (error) {
      const message = error instanceof Error ? error.message : '发送失败，请检查邮件内容。'
      setState({ error: message })
      toast.error(message)
    } finally {
      sendInProgress.current = false
      setPending(false)
    }
  }

  const submitEmail = async (formData: FormData) => {
    try {
      const response = await fetch('/api/admin/email/send', {
        method: 'POST',
        body: formData,
      })
      const result = (await response.json().catch(() => null)) as SendAdminEmailState | null
      const nextState = result || {
        error: `邮件请求失败（HTTP ${response.status}）。`,
      }

      setState(nextState)

      if (nextState.success) {
        toast.success(nextState.message || '邮件已发送。')
        recipientCheckVersion.current++
        setCheckingRecipients(false)
        setSender(defaultSender)
        setRecipients('')
        setCc('')
        setSubject('')
        setAttachments([])
        setRecipientHistory(null)
        setBody({ text: '' })
        setTemplateNotice('')
        router.refresh()
        return
      }

      if (nextState.error) {
        toast.error(nextState.error)
        return
      }

      const fieldError = getFirstFieldError(nextState.errors)
      if (fieldError) {
        toast.error(fieldError)
      }
    } catch (error) {
      const nextState = {
        error: error instanceof Error ? error.message : '发送邮件时发生错误。',
      }
      setState(nextState)
      toast.error(nextState.error)
    }
  }

  const canCheckRecipientHistory = recipients.trim().length > 0 && !checkingRecipients
  const canSend = smtpConfigured && !pending && Boolean(sender.trim() && recipients.trim() && subject.trim() && body.text.trim())
  const ccError = state.errors?.cc?.[0]

  return (
    <MailboxComposeDialog open={open} onClose={onClose} closeDisabled={pending} closeLabel="收起写信"
      title="写邮件" icon={PenLine} formId="mailbox-compose" formRef={formRef} editorRef={bodyRef}
      focusOnOpen={() => recipientRef.current?.focus({ preventScroll: true })} onSubmit={handleSubmit}>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        <fieldset disabled={pending} className="min-w-0 space-y-3 disabled:opacity-70">
          <legend className="sr-only">编辑新邮件</legend>
          {state.error && (
            <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {state.error}
            </div>
          )}

          {state.success && state.message && (
            <div role="status" className="rounded-lg border border-green-600/20 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-950/60 dark:text-green-200">
              <p>{state.message}</p>
              {state.requestId && (
                <p className="mt-1 text-xs opacity-80">服务请求编号： {state.requestId}</p>
              )}
            </div>
          )}

          <div>
            <div className="flex min-w-0 items-center gap-2">
              <Label htmlFor="sender" className="shrink-0 text-xs text-muted-foreground">发件人</Label>
              <Input id="sender" name="sender" type="email" value={sender} required placeholder={defaultSender}
                className="h-7 w-64 min-w-0 border-transparent bg-transparent px-1 text-xs font-medium shadow-none hover:border-input focus-visible:border-ring dark:bg-transparent md:text-xs"
                onChange={event => setSender(event.target.value)} />
            </div>
            {state.errors?.sender && <p className="text-sm text-destructive">{state.errors.sender[0]}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <Label htmlFor="to">收件人</Label>
              <Button type="button" variant="link" size="sm" disabled={!canCheckRecipientHistory}
                onClick={handleCheckRecipientHistory} className="h-7 px-1 text-xs">
                {checkingRecipients ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Search className="size-3.5" aria-hidden="true" />}
                {checkingRecipients ? '查询中…' : '查询发送记录'}
              </Button>
            </div>
            <Textarea ref={recipientRef} id="to" name="to" rows={1} value={recipients}
              onChange={handleRecipientsChange} placeholder="name@example.com, another@example.com"
              aria-describedby="mail-recipient-help" className="min-h-9" required />
            <p id="mail-recipient-help" className="text-xs text-muted-foreground">多个邮箱可用英文逗号、分号或换行分隔。</p>
            {recipientHistory?.results && (
              <div className="min-w-0 space-y-2 rounded-lg border bg-muted/20 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">收件人发送记录</p>
                  {recipientHistory.summary && (
                    <p className="text-xs text-muted-foreground">
                      已发送过 {recipientHistory.summary.sentBefore} 人 · 新收件人 {recipientHistory.summary.newRecipients} 人
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  {recipientHistory.results.map((item) => {
                    const hasHistory = item.sentCount > 0

                    return (
                      <div
                        key={item.email}
                        className={`rounded-md border px-3 py-2 text-sm ${
                          hasHistory
                            ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                            : 'border-green-200 bg-green-50 text-green-950 dark:border-green-800 dark:bg-green-950/50 dark:text-green-200'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {hasHistory ? (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="break-all font-medium">{item.email}</p>
                            <p className="text-xs">
                              {hasHistory
                                ? `已发送 ${item.sentCount} 次，最近一次 ${formatDateTime(item.latestSentAt)}${item.latestSource ? ` [${RECIPIENT_HISTORY_SOURCE_LABELS[item.latestSource]}]` : ''}${item.latestSubject ? ` - ${item.latestSubject}` : ''}`
                                : '暂无发信记录（含主动发信、会话回复与同步发件）。'}
                            </p>
                            {item.recentItems.length > 1 && (
                              <div className="space-y-0.5 pt-1 text-xs opacity-80">
                                {item.recentItems.slice(1).map((recentItem) => (
                                  <p key={`${recentItem.source || 'manual'}-${recentItem.id}`} className="truncate">
                                    {formatDateTime(recentItem.createdAt)}
                                    {recentItem.source ? ` [${RECIPIENT_HISTORY_SOURCE_LABELS[recentItem.source]}]` : ''} - {recentItem.subject}
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            {state.errors?.to && (
              <p className="text-sm text-destructive">{state.errors.to[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mail-compose-cc">抄送</Label>
            <Textarea id="mail-compose-cc" name="cc" rows={1} value={cc}
              onChange={event => {
                setCc(event.target.value)
                if (ccError) setState(current => ({ ...current, errors: { ...current.errors, cc: [] } }))
              }}
              placeholder="选填"
              aria-invalid={Boolean(ccError)}
              aria-describedby={ccError ? 'mail-recipient-help mail-compose-cc-error' : 'mail-recipient-help'}
              className="min-h-9" />
            {ccError && <p id="mail-compose-cc-error" className="text-sm text-destructive">{ccError}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="subject">主题</Label>
            <Input id="subject" name="subject" value={subject} onChange={event => setSubject(event.target.value)}
              placeholder="填写邮件主题" maxLength={200} required />
            {state.errors?.subject && <p className="text-sm text-destructive">{state.errors.subject[0]}</p>}
          </div>

          <details className="group rounded-lg border border-blue-100 bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/60">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#122c49] focus-visible:outline-ring dark:text-slate-100">
              <FileText className="size-4 text-[#245cca] dark:text-blue-300" aria-hidden="true" />邮件模板
              <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="flex flex-wrap items-center gap-2 border-t p-3">
              <Button type="button" size="sm" variant="outline" onClick={() => applyBuiltInTemplate('proposal')}>正式邮件</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => applyBuiltInTemplate('quotationProgress')}>报价进度</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => applyBuiltInTemplate('facebookInquiry')}>Facebook 含目录</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => applyBuiltInTemplate('facebookInquiryNoCatalogue')}>Facebook 无目录</Button>
            </div>
          </details>

          <div className="min-w-0 space-y-2">
            {templateNotice && <p role="status" className="text-xs leading-relaxed text-muted-foreground">{templateNotice}</p>}
            <MailboxBodyEditor id="compose-body" label="邮件正文" placeholder="输入邮件正文，可将附件拖到这里…" ref={bodyRef}
              text={body.text} html={body.html} readOnly={pending} onChange={setBody} onDropFiles={appendFiles}
              onSubmitShortcut={() => { if (canSend) formRef.current?.requestSubmit() }} />
            {state.errors?.htmlContent && <p role="alert" className="text-sm text-destructive">{state.errors.htmlContent[0]}</p>}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Input
                ref={fileInputRef}
                id="attachments" aria-label="选择邮件附件"
                type="file"
                multiple
                accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/jpeg,image/png,image/gif,image/webp,.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                onChange={event => {
                  appendFiles(Array.from(event.target.files || []))
                  event.target.value = ''
                }}
                className="hidden"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Paperclip className="size-4" aria-hidden="true" />
                添加附件
              </Button>
              <span className="text-xs text-muted-foreground">支持 PDF、Word、Excel 和图片，最多 5 个文件，合计 25 MB。</span>
            </div>

            {attachments.length > 0 && (
              <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
                {attachments.map((attachment, index) => (
                  <div
                    key={`${attachment.name}-${attachment.size}-${attachment.lastModified}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-md bg-background px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{attachment.name}</p>
                      <p className="text-xs text-muted-foreground">{formatAttachmentSize(attachment.size)}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeAttachment(index)}
                      aria-label={`移除附件 ${attachment.name}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {state.errors?.attachments && (
              <p className="text-sm text-destructive">{state.errors.attachments[0]}</p>
            )}
          </div>

        </fieldset>
      </div>
      <MailboxComposeFooter>
        <Button type="submit" disabled={!canSend}
          className="bg-[#245cca] text-white shadow-xs hover:bg-blue-800">
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
          {pending ? '正在发送…' : '发送邮件'}
        </Button>
        <p className={smtpConfigured ? 'text-xs leading-relaxed text-slate-500 dark:text-slate-400' : 'text-xs text-destructive'}>
          {smtpConfigured ? 'Ctrl / ⌘ + Enter 发送 · 收起后可在当前页面继续编辑。' : '发信服务尚未配置，请检查 SMTP2GO 连接。'}
        </p>
      </MailboxComposeFooter>
    </MailboxComposeDialog>
  )
})

function formatAttachmentSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.round((bytes / 1024) * 10) / 10}KB`
  }

  return `${Math.round((bytes / 1024 / 1024) * 10) / 10}MB`
}

function formatDateTime(value?: string) {
  if (!value) {
    return '时间未知'
  }

  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function getFirstFieldError(errors?: Record<string, string[]>) {
  if (!errors) {
    return null
  }

  for (const messages of Object.values(errors)) {
    const message = messages[0]
    if (message) {
      return message
    }
  }

  return null
}

const proposalBodyHtml = [
  `<p>Thank you for contacting ${MAIL_BRAND_NAME}. We are pleased to support your PPE procurement requirements and provide a clear quotation plan based on your project scope, product standards, quantity, and delivery schedule.</p>`,
  '<p>To prepare an accurate proposal, please share any available details for the products you need, including categories, specifications, size range, required certifications, packaging requirements, destination country, and expected delivery timeline.</p>',
  '<p><strong>Recommended information for quotation</strong></p><ul>',
  '<li>Product name, model, material, or reference image</li>',
  '<li>Quantity, size ratio, color, logo, and packaging requirements</li>',
  '<li>Applicable safety standards or certification requirements</li>',
  '<li>Delivery country, target shipping method, and required lead time</li></ul>',
  '<p>Once we receive your requirements, our sales team will review the details and reply with product recommendations, pricing, MOQ, production lead time, and shipping options.</p>',
].join('')

function templateBodyHtml(template: ReplyEmailTemplate | null) {
  const paragraphs = template?.paragraphs.map((paragraph, index) => {
    const catalogue = template.catalogueUrl && index === template.paragraphs.length - 2
      ? `<p><strong>Product catalogue</strong></p><p>You may also check our product catalogue here:<br><a href="${template.catalogueUrl}">${template.catalogueUrl}</a></p>`
      : ''
    return `<p>${paragraph}</p>${catalogue}`
  }).join('') ?? proposalBodyHtml
  return [
    `<p>${template?.greeting || 'Dear [Customer Name],'}</p>`,
    paragraphs,
    MAIL_SIGNATURE_HTML,
    '<p>Specialized in one-stop PPE supply for engineering, construction, and industrial safety projects.</p>',
  ].join('')
}

function importHistoryBody(item: AdminEmailHistoryItem): { content: ReplyContent; notice: string } {
  const html = item.htmlBody || editorJsToEmailContent(item.editorContent).htmlBody
  const fallback = () => readReplyContent(plainReplyFragment(item.textBody))
  if (!html) return { content: fallback(), notice: '' }

  // Keep arbitrary historical markup inert. Only the editor's cleaned fragment reaches the live DOM.
  const source = document.createElement('template')
  source.innerHTML = html
  const images = Array.from(source.content.querySelectorAll('img'))
    .filter(image => image.getAttribute('src') !== MAIL_SIGNATURE_LOGO.src)
  const complexLayout = Array.from(source.content.querySelectorAll('table, style, [style], figure, h1, h2, h3, h4, h5, h6')).some(element => {
    if (element.tagName === 'IMG' && element.getAttribute('src') === MAIL_SIGNATURE_LOGO.src) return false
    if (element.tagName === 'DIV' && element.getAttribute('style') === composeBodyStyle) return false
    return !signaturePartAttributes(element.localName, element.getAttribute('data-mail-signature-part'))
  })
  for (const image of images) {
    const url = normalizeReplyLink(image.getAttribute('src') || '')
    const description = image.alt.trim() || 'Image'
    if (url && !image.closest('a')) {
      const link = document.createElement('a')
      link.setAttribute('href', url)
      link.textContent = description
      image.replaceWith(link)
    } else {
      image.replaceWith(document.createTextNode(description))
    }
  }
  for (const element of source.content.querySelectorAll('td, th, h1, h2, h3, h4, h5, h6')) {
    if (signaturePartAttributes(element.localName, element.getAttribute('data-mail-signature-part'))) continue
    const block = document.createElement('div')
    const target = element.matches('td') ? block : block.appendChild(document.createElement('strong'))
    target.append(...Array.from(element.childNodes))
    element.replaceWith(block)
  }
  // HTML indentation is normally collapsed by the browser. Keep it out of the pre-wrapped editor.
  const walker = document.createTreeWalker(source.content, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (!node.parentElement?.closest('pre,[style*="white-space:pre"],[style*="white-space: pre"]')) {
      node.data = node.data.replace(/[\t\n\r ]+/g, ' ')
    }
  }
  const content = readReplyContent(safeReplyFragment(source.innerHTML))
  const notice = images.length
    ? '原邮件已转换为可编辑正文，图片以链接或文字说明显示。'
    : complexLayout ? '原邮件的排版已转换为下方的可编辑正文。' : ''
  return { content: content.text.trim() ? content : fallback(), notice }
}
