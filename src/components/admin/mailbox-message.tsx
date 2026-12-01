'use client'

import { useId, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Download, Paperclip, Reply, ReplyAll } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MailboxMessage as Message } from '@/lib/mailbox/types'
import { formatMailboxAddress, formatMailboxDate, formatMailboxSize } from './mailbox-client'
import { MailboxRichFrame, MailboxRichLoading, useMailboxRichContent } from './mailbox-rich-content'

interface MailboxMessageProps {
  message: Message
  selected: boolean
  defaultExpanded?: boolean
  onReply: (message: Message, mode: 'reply' | 'replyAll') => void
}

export function MailboxMessage({ message, selected, defaultExpanded = true, onReply }: MailboxMessageProps) {
  const [expandedOverride, setExpandedOverride] = useState<boolean | null>(null)
  const [viewMode, setViewMode] = useState<'rich' | 'plain'>('rich')
  const expanded = expandedOverride ?? defaultExpanded
  const bodyId = useId()
  const rich = useMailboxRichContent(message.id, expanded)
  const hasRichHtml = Boolean(rich.data?.html)
  const showRichFrame = hasRichHtml && viewMode === 'rich'
  const showStoredBody = (!rich.loading && !hasRichHtml) || (hasRichHtml && viewMode === 'plain')
  const hasBodyText = Boolean(message.textBody.trim())
  const incoming = message.direction === 'INBOUND'
  const DirectionIcon = incoming ? ArrowDownLeft : ArrowUpRight
  const sender = formatMailboxAddress(message.from)
  const date = formatMailboxDate(message.sentAt)

  return (
    <article className={`min-w-0 rounded-lg border bg-card ${selected ? 'border-primary/40' : ''}`}>
      <h3>
        <button type="button" aria-expanded={expanded} aria-controls={bodyId}
          aria-label={`${expanded ? '收起' : '展开'}${incoming ? '来信' : '已发邮件'} · ${sender} · ${date}（北京时间）${message.attachments.length ? ` · ${message.attachments.length} 个附件` : ''}`}
          className="flex w-full min-w-0 items-start gap-2.5 rounded-lg px-3 py-3 text-left hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:gap-3 sm:px-4"
          onClick={() => setExpandedOverride(!expanded)}>
          <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${incoming ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
            <DirectionIcon className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 break-all text-sm font-semibold">{message.from.name || message.from.address}</span>
              <time dateTime={message.sentAt} title={`${date}（北京时间）`} className="text-xs font-normal text-muted-foreground">{date}</time>
            </span>
            <span className="mt-1 flex min-w-0 items-center gap-2 text-xs font-normal text-muted-foreground">
              <span className="shrink-0">{incoming ? '收到' : '已发'}</span>
              {message.attachments.length > 0 && <span className="inline-flex shrink-0 items-center gap-1" aria-label={`${message.attachments.length} 个附件`}><Paperclip className="size-3" aria-hidden="true" />{message.attachments.length}</span>}
              <span className="truncate">{expanded ? message.from.name && message.from.address : message.textBody.slice(0, 160) || message.subject}</span>
            </span>
          </span>
          <ChevronDown className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} hidden={!expanded}>
        {expanded && <div className="space-y-4 border-t px-3 py-4 sm:px-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <details className="min-w-0 flex-1 text-xs text-muted-foreground">
              <summary className="w-fit cursor-pointer whitespace-nowrap rounded py-1.5 font-medium hover:text-foreground focus-visible:outline-ring">收发详情</summary>
              <dl className="mt-1 space-y-1.5 break-words [overflow-wrap:anywhere]">
                <div><dt className="inline font-medium">主题：</dt><dd className="inline">{message.subject || '（无主题）'}</dd></div>
                <div><dt className="inline font-medium">发件人：</dt><dd className="inline">{sender}</dd></div>
                <div><dt className="inline font-medium">收件人：</dt><dd className="inline">{message.to.map(formatMailboxAddress).join(', ') || '未提供'}</dd></div>
                {message.cc.length > 0 && <div><dt className="inline font-medium">抄送：</dt><dd className="inline">{message.cc.map(formatMailboxAddress).join(', ')}</dd></div>}
                {message.replyTo.length > 0 && <div><dt className="inline font-medium">回复地址：</dt><dd className="inline">{message.replyTo.map(formatMailboxAddress).join(', ')}</dd></div>}
                <div><dt className="inline font-medium">时间：</dt><dd className="inline">{date}（北京时间）</dd></div>
              </dl>
            </details>
            {hasRichHtml && <div role="group" aria-label="正文显示方式" className="inline-flex shrink-0 items-center rounded-md border bg-muted/30 p-0.5 text-xs">
              <button type="button" aria-pressed={viewMode === 'rich'} onClick={() => setViewMode('rich')}
                className={`rounded px-2 py-1 transition-colors ${viewMode === 'rich' ? 'bg-background font-medium text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}>
                原样式
              </button>
              <button type="button" aria-pressed={viewMode === 'plain'} onClick={() => setViewMode('plain')}
                className={`rounded px-2 py-1 transition-colors ${viewMode === 'plain' ? 'bg-background font-medium text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}>
                纯文本
              </button>
            </div>}
          </div>
          {(rich.loading || rich.error) && <MailboxRichLoading error={rich.error} onRetry={rich.retry} />}
          {showRichFrame && rich.data?.html && (
            <MailboxRichFrame html={rich.data.html} hasRemoteImages={rich.data.hasRemoteImages} omittedImages={rich.data.omittedImages} title="原邮件样式" />
          )}
          {showStoredBody && hasBodyText && (
            <div dir="auto" className="whitespace-pre-wrap break-words text-sm leading-relaxed [overflow-wrap:anywhere]">{message.textBody}</div>
          )}
          {showStoredBody && !hasBodyText && !rich.error && <p className="text-sm text-muted-foreground">{message.attachments.length ? '正文为空，附件见下方。' : '这封邮件没有可显示的正文。'}</p>}
          {message.attachments.length > 0 && <ul className="flex min-w-0 flex-wrap gap-2" aria-label="邮件附件">
            {message.attachments.map((attachment) => <li key={attachment.index} className="min-w-0 max-w-full">
              <a className="inline-flex max-w-full items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                href={`/api/admin/mailbox/messages/${encodeURIComponent(message.id)}/attachments/${attachment.index}`} download>
                <Download className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{attachment.filename}</span>
                <span className="shrink-0 text-muted-foreground">{formatMailboxSize(attachment.size)}</span>
              </a>
            </li>)}
          </ul>}
          {incoming && <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Button type="button" variant="outline" size="sm" disabled={!message.messageId} onClick={() => onReply(message, 'reply')}><Reply aria-hidden="true" />回复此邮件</Button>
            <Button type="button" variant="ghost" size="sm" disabled={!message.messageId} onClick={() => onReply(message, 'replyAll')}><ReplyAll aria-hidden="true" />回复全部</Button>
            {!message.messageId && <p className="text-xs text-muted-foreground">原邮件缺少 Message-ID，无法关联回复。</p>}
          </div>}
        </div>}
      </div>
    </article>
  )
}
