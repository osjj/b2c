'use client'

import { useId, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Download, Paperclip, Reply, ReplyAll } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MailboxMessage as Message } from '@/lib/mailbox/types'
import { formatMailboxAddress, formatMailboxDate, formatMailboxSize } from './mailbox-client'
import { MailboxRichFrame, MailboxRichLoading, useMailboxRichContent } from './mailbox-rich-content'

interface MailboxMessageProps {
  message: Message
  ownAddresses?: string[]
  selected: boolean
  defaultExpanded?: boolean
  onReply: (message: Message, mode: 'reply' | 'replyAll') => void
}

export function MailboxMessage({ message, ownAddresses = [], selected, defaultExpanded = true, onReply }: MailboxMessageProps) {
  const [expandedOverride, setExpandedOverride] = useState<boolean | null>(null)
  const [viewMode, setViewMode] = useState<'rich' | 'plain'>('rich')
  const expanded = expandedOverride ?? defaultExpanded
  const bodyId = useId()
  const rich = useMailboxRichContent(message.id, expanded)
  const hasRichHtml = Boolean(rich.data?.html)
  const showRichFrame = hasRichHtml && viewMode === 'rich'
  const showStoredBody = (!rich.loading && !hasRichHtml) || (hasRichHtml && viewMode === 'plain')
  const hasBodyText = Boolean(message.textBody.trim())
  const ownSet = new Set(ownAddresses.map((address) => address.toLowerCase()))
  const recipients = [...message.to, ...message.cc].map((item) => item.address.toLowerCase()).filter(Boolean)
  const isSelfNotice = ownSet.size > 0
    && ownSet.has(message.from.address.toLowerCase())
    && recipients.length > 0
    && recipients.every((address) => ownSet.has(address))
  const incoming = message.direction === 'INBOUND'
  const DirectionIcon = incoming || isSelfNotice ? ArrowDownLeft : ArrowUpRight
  const sender = formatMailboxAddress(message.from)
  const date = formatMailboxDate(message.sentAt)
  const roleLabel = isSelfNotice ? '网站询盘' : incoming ? '收到' : '已发'

  return (
    <article className={`min-w-0 overflow-hidden rounded-xl border bg-white shadow-xs transition-colors dark:bg-card ${
      selected
        ? 'border-sky-400 ring-2 ring-sky-400/20 dark:border-sky-500'
        : isSelfNotice
          ? 'border-indigo-200/80 border-l-[3px] border-l-indigo-400 dark:border-indigo-900'
          : incoming
            ? 'border-slate-200/90 border-l-[3px] border-l-sky-400 dark:border-border dark:border-l-sky-500'
            : 'border-emerald-200/70 dark:border-emerald-900/60'
    }`}>
      <h3>
        <button type="button" aria-expanded={expanded} aria-controls={bodyId}
          aria-label={`${expanded ? '收起' : '展开'}${isSelfNotice ? '网站询盘通知' : incoming ? '来信' : '已发邮件'} · ${sender} · ${date}（北京时间）${message.attachments.length ? ` · ${message.attachments.length} 个附件` : ''}`}
          className={`flex w-full min-w-0 items-start gap-2.5 px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500 sm:gap-3 sm:px-4 ${
            isSelfNotice
              ? 'bg-indigo-50/40 hover:bg-indigo-50/70 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/35'
              : incoming
                ? 'bg-white hover:bg-sky-50/40 dark:bg-card dark:hover:bg-sky-950/25'
                : 'bg-emerald-50/35 hover:bg-emerald-50/65 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35'
          }`}
          onClick={() => setExpandedOverride(!expanded)}>
          <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
            isSelfNotice
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
              : incoming
                ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
          }`}>
            <DirectionIcon className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 break-all text-sm font-semibold text-slate-900 dark:text-slate-50">{message.from.name || message.from.address}</span>
              <time dateTime={message.sentAt} title={`${date}（北京时间）`} className="text-xs font-normal text-slate-500 dark:text-slate-400">{date}</time>
            </span>
            <span className="mt-1 flex min-w-0 items-center gap-2 text-xs font-normal text-slate-500 dark:text-slate-400">
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                isSelfNotice
                  ? 'bg-indigo-100/80 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                  : incoming
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'bg-emerald-100/70 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
              }`}>{roleLabel}</span>
              {message.attachments.length > 0 && <span className="inline-flex shrink-0 items-center gap-1 font-medium text-sky-600 dark:text-sky-400" aria-label={`${message.attachments.length} 个附件`}><Paperclip className="size-3" aria-hidden="true" />{message.attachments.length}</span>}
              <span className="truncate">{expanded ? message.from.name && message.from.address : message.textBody.slice(0, 160) || message.subject}</span>
            </span>
          </span>
          <ChevronDown className={`mt-1 size-4 shrink-0 text-slate-400 transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} hidden={!expanded}>
        {expanded && <div className="space-y-4 border-t border-slate-100 px-3 py-4 dark:border-border sm:px-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <details className="min-w-0 flex-1 text-xs text-slate-500 dark:text-slate-400">
              <summary className="w-fit cursor-pointer whitespace-nowrap rounded py-1.5 font-medium text-slate-600 hover:text-sky-700 focus-visible:outline-sky-500 dark:text-slate-300 dark:hover:text-sky-300">收发详情</summary>
              <dl className="mt-1 space-y-1.5 break-words rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 [overflow-wrap:anywhere] dark:border-border dark:bg-muted/30">
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">主题：</dt><dd className="inline">{message.subject || '（无主题）'}</dd></div>
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">发件人：</dt><dd className="inline">{sender}</dd></div>
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">收件人：</dt><dd className="inline">{message.to.map(formatMailboxAddress).join(', ') || '未提供'}</dd></div>
                {message.cc.length > 0 && <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">抄送：</dt><dd className="inline">{message.cc.map(formatMailboxAddress).join(', ')}</dd></div>}
                {message.replyTo.length > 0 && <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">回复地址：</dt><dd className="inline">{message.replyTo.map(formatMailboxAddress).join(', ')}</dd></div>}
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">时间：</dt><dd className="inline">{date}（北京时间）</dd></div>
              </dl>
            </details>
            {hasRichHtml && <div role="group" aria-label="正文显示方式" className="inline-flex shrink-0 items-center rounded-lg border border-sky-200/70 bg-sky-50/50 p-0.5 text-xs dark:border-sky-900 dark:bg-sky-950/30">
              <button type="button" aria-pressed={viewMode === 'rich'} onClick={() => setViewMode('rich')}
                className={`rounded-md px-2.5 py-1 transition-colors ${viewMode === 'rich' ? 'bg-white font-medium text-sky-700 shadow-xs dark:bg-sky-900/70 dark:text-sky-100' : 'text-slate-600 hover:text-sky-700 dark:text-slate-400'}`}>
                原样式
              </button>
              <button type="button" aria-pressed={viewMode === 'plain'} onClick={() => setViewMode('plain')}
                className={`rounded-md px-2.5 py-1 transition-colors ${viewMode === 'plain' ? 'bg-white font-medium text-sky-700 shadow-xs dark:bg-sky-900/70 dark:text-sky-100' : 'text-slate-600 hover:text-sky-700 dark:text-slate-400'}`}>
                纯文本
              </button>
            </div>}
          </div>
          {(rich.loading || rich.error) && <MailboxRichLoading error={rich.error} onRetry={rich.retry} />}
          {showRichFrame && rich.data?.html && (
            <MailboxRichFrame html={rich.data.html} hasRemoteImages={rich.data.hasRemoteImages} omittedImages={rich.data.omittedImages} title="原邮件样式" />
          )}
          {showStoredBody && hasBodyText && (
            <div dir="auto" className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere] dark:text-slate-200">{message.textBody}</div>
          )}
          {showStoredBody && !hasBodyText && !rich.error && <p className="text-sm text-slate-500">{message.attachments.length ? '正文为空，附件见下方。' : '这封邮件没有可显示的正文。'}</p>}
          {message.attachments.length > 0 && <ul className="flex min-w-0 flex-wrap gap-2" aria-label="邮件附件">
            {message.attachments.map((attachment) => <li key={attachment.index} className="min-w-0 max-w-full">
              <a className="inline-flex max-w-full items-center gap-2 rounded-lg border border-sky-200/80 bg-sky-50/50 px-3 py-2 text-xs text-sky-950 transition-colors hover:border-sky-300 hover:bg-sky-100/70 focus-visible:outline-2 focus-visible:outline-sky-500 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-100 dark:hover:bg-sky-900/50"
                href={`/api/admin/mailbox/messages/${encodeURIComponent(message.id)}/attachments/${attachment.index}`} download>
                <Download className="size-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span className="truncate font-medium">{attachment.filename}</span>
                <span className="shrink-0 text-sky-700/70 dark:text-sky-300/70">{formatMailboxSize(attachment.size)}</span>
              </a>
            </li>)}
          </ul>}
          {incoming && <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-border">
            <Button type="button" variant="outline" size="sm" disabled={!message.messageId} onClick={() => onReply(message, 'reply')}
              className="border-sky-200 bg-sky-50/70 text-sky-700 hover:border-sky-300 hover:bg-sky-100/80 hover:text-sky-800 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
              <Reply aria-hidden="true" />回复此邮件
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={!message.messageId} onClick={() => onReply(message, 'replyAll')}
              className="text-slate-600 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-300 dark:hover:bg-sky-950/40">
              <ReplyAll aria-hidden="true" />回复全部
            </Button>
            {!message.messageId && <p className="text-xs text-muted-foreground">原邮件缺少 Message-ID，无法关联回复。</p>}
          </div>}
        </div>}
      </div>
    </article>
  )
}
