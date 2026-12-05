'use client'

import { useId, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, Download, FileText, Globe2, Paperclip, Reply, ReplyAll } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { MailboxMessage as Message } from '@/lib/mailbox/types'
import { cn } from '@/lib/utils'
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
  const DirectionIcon = isSelfNotice ? Globe2 : incoming ? ArrowDownLeft : ArrowUpRight
  const sender = formatMailboxAddress(message.from)
  const date = formatMailboxDate(message.sentAt)
  const roleLabel = isSelfNotice ? '网站询盘' : incoming ? '收到' : '已发'

  return (
    <article className={cn('min-w-0 overflow-hidden rounded-xl border bg-white transition-colors dark:bg-card',
      selected ? 'border-[#245cca] ring-2 ring-blue-500/15 dark:border-blue-400' : 'border-slate-200 dark:border-slate-700',
      expanded && 'shadow-[0_2px_8px_rgba(18,44,73,0.05)]',
    )}>
      <h3>
        <button type="button" aria-expanded={expanded} aria-controls={bodyId}
          aria-label={`${expanded ? '收起' : '展开'}${isSelfNotice ? '网站询盘通知' : incoming ? '来信' : '已发邮件'} · ${sender} · ${date}（北京时间）${message.attachments.length ? ` · ${message.attachments.length} 个附件` : ''}`}
          className={cn('flex w-full min-w-0 items-start gap-2.5 px-3 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500 sm:gap-3 sm:px-4',
            incoming || isSelfNotice ? 'hover:bg-slate-50 dark:hover:bg-slate-800/60' : 'bg-[#f2f6fc] hover:bg-[#eaf1fa] dark:bg-blue-950/30 dark:hover:bg-blue-950/60',
          )}
          onClick={() => setExpandedOverride(!expanded)}>
          <span className={cn('mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl',
            incoming || isSelfNotice ? 'bg-[#e8effc] text-[#245cca] dark:bg-blue-900/50 dark:text-blue-200' : 'bg-[#122c49] text-blue-50 dark:bg-slate-700 dark:text-blue-100',
          )}>
            <DirectionIcon className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 break-all text-sm font-semibold text-[#122c49] dark:text-slate-50">{message.from.name || message.from.address}</span>
              <time dateTime={message.sentAt} title={`${date}（北京时间）`} className="text-[11px] font-normal tabular-nums text-slate-500 dark:text-slate-400">{date}</time>
            </span>
            <span className="mt-1 flex min-w-0 items-center gap-2 text-xs font-normal text-slate-500 dark:text-slate-400">
              <span className={cn('shrink-0 text-[11px] font-semibold', incoming || isSelfNotice ? 'text-[#245cca] dark:text-blue-300' : 'text-[#425c78] dark:text-slate-300')}>{roleLabel}</span>
              {message.attachments.length > 0 && <span className="inline-flex shrink-0 items-center gap-1 text-slate-600 dark:text-slate-300" aria-label={`${message.attachments.length} 个附件`}><Paperclip className="size-3" aria-hidden="true" />{message.attachments.length}</span>}
              <span className="truncate">{expanded ? message.from.name && message.from.address : message.textBody.slice(0, 160) || message.subject}</span>
            </span>
          </span>
          <ChevronDown className={`mt-1 size-4 shrink-0 text-slate-400 transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} hidden={!expanded}>
        {expanded && <div className="space-y-4 border-t border-slate-100 px-3 pt-3 pb-4 dark:border-slate-700 sm:px-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <details className="min-w-0 flex-1 text-xs text-slate-500 dark:text-slate-400">
              <summary className="w-fit cursor-pointer whitespace-nowrap rounded py-1.5 font-medium text-slate-600 hover:text-[#245cca] focus-visible:outline-blue-500 dark:text-slate-300 dark:hover:text-blue-300">收发详情</summary>
              <dl className="mt-1 space-y-1.5 break-words rounded-lg bg-slate-50 p-3 leading-relaxed [overflow-wrap:anywhere] dark:bg-slate-800/70">
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">主题：</dt><dd className="inline">{message.subject || '（无主题）'}</dd></div>
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">发件人：</dt><dd className="inline">{sender}</dd></div>
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">收件人：</dt><dd className="inline">{message.to.map(formatMailboxAddress).join(', ') || '未提供'}</dd></div>
                {message.cc.length > 0 && <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">抄送：</dt><dd className="inline">{message.cc.map(formatMailboxAddress).join(', ')}</dd></div>}
                {message.replyTo.length > 0 && <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">回复地址：</dt><dd className="inline">{message.replyTo.map(formatMailboxAddress).join(', ')}</dd></div>}
                <div><dt className="inline font-medium text-slate-700 dark:text-slate-200">时间：</dt><dd className="inline">{date}（北京时间）</dd></div>
              </dl>
            </details>
            {hasRichHtml && <div role="group" aria-label="正文显示方式" className="inline-flex shrink-0 items-center rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
              <button type="button" aria-pressed={viewMode === 'rich'} onClick={() => setViewMode('rich')}
                className="rounded-md px-2.5 py-1 text-slate-600 transition-colors hover:text-[#245cca] focus-visible:outline-blue-500 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-[#245cca] aria-pressed:shadow-xs dark:text-slate-300 dark:hover:text-blue-200 dark:aria-pressed:bg-slate-700 dark:aria-pressed:text-blue-200">
                原样式
              </button>
              <button type="button" aria-pressed={viewMode === 'plain'} onClick={() => setViewMode('plain')}
                className="rounded-md px-2.5 py-1 text-slate-600 transition-colors hover:text-[#245cca] focus-visible:outline-blue-500 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-[#245cca] aria-pressed:shadow-xs dark:text-slate-300 dark:hover:text-blue-200 dark:aria-pressed:bg-slate-700 dark:aria-pressed:text-blue-200">
                纯文本
              </button>
            </div>}
          </div>
          {(rich.loading || rich.error) && <MailboxRichLoading error={rich.error} onRetry={rich.retry} />}
          {showRichFrame && rich.data?.html && (
            <MailboxRichFrame html={rich.data.html} hasRemoteImages={rich.data.hasRemoteImages} omittedImages={rich.data.omittedImages} title="原邮件样式" />
          )}
          {showStoredBody && hasBodyText && (
            <div dir="auto" className="max-w-[80ch] whitespace-pre-wrap break-words text-sm leading-7 text-slate-800 [overflow-wrap:anywhere] dark:text-slate-200">{message.textBody}</div>
          )}
          {showStoredBody && !hasBodyText && !rich.error && <p className="text-sm text-slate-500 dark:text-slate-400">{message.attachments.length ? '正文为空，附件见下方。' : '这封邮件没有可显示的正文。'}</p>}
          {message.attachments.length > 0 && <ul className="flex min-w-0 flex-wrap gap-2" aria-label="邮件附件">
            {message.attachments.map((attachment) => <li key={attachment.index} className="min-w-0 max-w-full">
              <a className="group inline-flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-2.5 pl-1.5 text-xs text-[#122c49] transition-colors hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-700 dark:hover:bg-blue-950/50"
                href={`/api/admin/mailbox/messages/${encodeURIComponent(message.id)}/attachments/${attachment.index}`} download>
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-white text-[#245cca] ring-1 ring-slate-200 dark:bg-slate-800 dark:text-blue-300 dark:ring-slate-700"><FileText className="size-4" aria-hidden="true" /></span>
                <span className="min-w-0"><span className="block truncate font-medium" title={attachment.filename}>{attachment.filename}</span><span className="block text-[11px] text-slate-500 dark:text-slate-400">{formatMailboxSize(attachment.size)}</span></span>
                <Download className="ml-1 size-3.5 shrink-0 text-slate-500 group-hover:text-[#245cca] dark:text-slate-400 dark:group-hover:text-blue-300" aria-hidden="true" />
              </a>
            </li>)}
          </ul>}
          {incoming && <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-border">
            <Button type="button" variant="outline" size="sm" disabled={!message.messageId} onClick={() => onReply(message, 'reply')}
              className="border-blue-200 bg-[#edf3ff] text-[#245cca] shadow-none hover:border-blue-300 hover:bg-blue-100 hover:text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:bg-blue-900">
              <Reply aria-hidden="true" />回复此邮件
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={!message.messageId} onClick={() => onReply(message, 'replyAll')}
              className="text-slate-600 hover:bg-slate-100 hover:text-[#122c49] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white">
              <ReplyAll aria-hidden="true" />回复全部
            </Button>
            {!message.messageId && <p className="text-xs text-muted-foreground">原邮件缺少 Message-ID，无法关联回复。</p>}
          </div>}
        </div>}
      </div>
    </article>
  )
}
