'use client'

import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Download, Loader2, Paperclip, RefreshCw, Search, Send, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { AdminEmailHistoryItem } from '@/lib/admin-email-store'
import type { AdminSentHistoryItem, AdminSentHistorySourceFilter } from '@/lib/admin-sent-history-types'

interface EmailHistoryTableProps {
  items: AdminSentHistoryItem[]
  page: number
  pageSize: number
  total: number
  query: string
  source?: AdminSentHistorySourceFilter
  loading?: boolean
  onSearch: (query: string) => void
  onSourceChange?: (source: AdminSentHistorySourceFilter) => void
  onPageChange: (page: number) => void
  onRefresh?: () => void
  onOpenThread: (threadKey: string, messageId: string) => void
  onUseAsTemplate: (item: AdminEmailHistoryItem) => boolean
}

const sourceLabels = {
  manual: '主动发信',
  reply: '会话回复',
  synced: '同步发件',
} satisfies Record<AdminSentHistoryItem['source'], string>

const sourceBadgeStyles = {
  manual: 'border-sky-200/90 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300',
  reply: 'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
  synced: 'border-indigo-200/90 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300',
} satisfies Record<AdminSentHistoryItem['source'], string>

const sourceFilters: Array<{ id: AdminSentHistorySourceFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'manual', label: '主动发信' },
  { id: 'reply', label: '会话回复' },
  { id: 'synced', label: '同步发件' },
]

function HistorySearch({ query, onSearch }: Pick<EmailHistoryTableProps, 'query' | 'onSearch'>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState(query)
  const [previousQuery, setPreviousQuery] = useState(query)
  if (previousQuery !== query) {
    setPreviousQuery(query)
    setInput(query)
  }

  return (
    <form role="search" aria-label="搜索发送记录" className="flex min-w-0 w-full items-center rounded-lg border border-slate-200/90 bg-white transition-colors focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-400/25 dark:border-border dark:bg-background sm:max-w-xs"
      onSubmit={event => { event.preventDefault(); const value = input.trim(); setInput(value); onSearch(value) }}>
      <Input ref={inputRef} type="text" autoComplete="off" spellCheck={false} maxLength={254}
        aria-label="搜索客户邮箱或主题" placeholder="搜索客户邮箱或主题" value={input} onChange={event => setInput(event.target.value)}
        className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2.5 shadow-none focus-visible:ring-0" />
      {(input || query) && <Button type="button" variant="ghost" size="icon-sm" aria-label="清空邮箱搜索"
        onClick={() => { setInput(''); onSearch(''); inputRef.current?.focus() }} className="text-slate-400 hover:text-slate-700"><X aria-hidden="true" /></Button>}
      <Button type="submit" variant="ghost" size="icon-sm" aria-label="搜索发送记录" className="text-sky-600 hover:bg-sky-50 hover:text-sky-700 dark:text-sky-400"><Search aria-hidden="true" /></Button>
    </form>
  )
}

export function EmailHistoryTable({
  items, page, pageSize, total, query, source = 'all', onSearch, onSourceChange, onPageChange, onRefresh, onOpenThread, onUseAsTemplate, loading = false,
}: EmailHistoryTableProps) {
  const [selectedItem, setSelectedItem] = useState<AdminEmailHistoryItem | null>(null)
  const detailTrigger = useRef<HTMLButtonElement | null>(null)
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const startItem = total > 0 ? (page - 1) * pageSize + 1 : 0
  const endItem = Math.min(page * pageSize, total)
  const hasFilters = Boolean(query) || source !== 'all'

  return (
    <>
      <section aria-label="发送记录" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 bg-slate-50/60 px-4 py-3 dark:border-border dark:bg-slate-900/40 sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">已发邮件</h2>
              {!loading && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium tabular-nums text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">共 {total} 封</span>}
            </div>
            {onSourceChange && (
              <div role="group" aria-label="按发送来源筛选" className="flex flex-wrap items-center gap-1">
                {sourceFilters.map((filter) => (
                  <Button
                    key={filter.id}
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-pressed={source === filter.id}
                    disabled={loading}
                    onClick={() => onSourceChange(filter.id)}
                    className={`h-7 px-2.5 text-xs transition-colors ${
                      source === filter.id
                        ? 'border border-sky-200/90 bg-sky-100/90 font-medium text-sky-800 shadow-xs hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-900/60 dark:text-sky-100'
                        : 'border border-transparent text-slate-600 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-300'
                    }`}
                  >
                    {filter.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className="flex min-w-0 w-full items-center gap-1.5 sm:w-auto">
            <HistorySearch query={query} onSearch={onSearch} />
            {onRefresh && (
              <Button type="button" size="icon-sm" variant="ghost" aria-label="刷新发送记录" title="刷新发送记录" disabled={loading} onClick={onRefresh}>
                <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : ''} />
              </Button>
            )}
          </div>
        </div>
        <div aria-busy={loading}>
          {loading && <p role="status" className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />正在加载发送记录…
          </p>}
          {items.length === 0 && !loading && (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-4 py-6 text-center">
              <Send className="size-7 text-muted-foreground" aria-hidden="true" />
              <p className="break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {query ? `没有找到与「${query}」匹配的发送记录。` : source !== 'all' ? `暂无「${sourceLabels[source]}」记录。` : '暂无发送记录'}
              </p>
              {hasFilters && <Button type="button" variant="outline" size="sm" onClick={() => { onSearch(''); onSourceChange?.('all') }}>查看全部发送记录</Button>}
            </div>
          )}
          {items.length > 0 && <ul className="divide-y">
            {items.map((item) => (
              <li key={item.source + ':' + item.id}>
                <button id={`sent-history-${item.source}-${item.id}`} type="button" disabled={loading} onClick={event => {
                  if (item.source === 'manual') {
                    detailTrigger.current = event.currentTarget
                    setSelectedItem(item.manual)
                  } else onOpenThread(item.threadKey, item.id)
                }}
                  className="flex w-full min-w-0 items-center gap-2.5 px-4 py-3.5 text-left transition-colors hover:bg-sky-50/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500 dark:hover:bg-sky-950/30 sm:gap-4 sm:px-5">
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-tight ${sourceBadgeStyles[item.source]}`}>
                        {sourceLabels[item.source]}
                      </span>
                      <time dateTime={item.sentAt} className="text-xs tabular-nums text-slate-400 dark:text-slate-500">{formatDateTime(item.sentAt)}</time>
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="min-w-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{item.subject || '（无主题）'}</span>
                      {item.attachmentCount > 0 && <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400" aria-label={`${item.attachmentCount} 个附件`}>
                        <Paperclip className="size-3" aria-hidden="true" />{item.attachmentCount}
                      </span>}
                    </span>
                    <span className="block truncate text-xs text-slate-600 dark:text-slate-300" title={item.to.join(', ')}>收件人 · {item.to.join(', ') || '未提供'}</span>
                    {item.cc.length > 0 && <span className="block truncate text-xs text-slate-500 dark:text-slate-400" title={item.cc.join(', ')}>抄送 · {item.cc.join(', ')}</span>}
                    {item.previewText && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.previewText}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400">
                    <span className="sr-only sm:not-sr-only">{item.source === 'manual' ? '查看详情' : '查看会话'}</span>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>}
        </div>
        {totalPages > 1 && <nav aria-label="发送记录分页" className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 sm:px-5">
          <span className="text-xs tabular-nums text-muted-foreground">{startItem}–{endItem} / {total} 封</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="icon-sm" aria-label="上一页发送记录" disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft aria-hidden="true" /></Button>
            <span className="text-xs tabular-nums text-muted-foreground">{page} / {totalPages} 页</span>
            <Button type="button" variant="outline" size="icon-sm" aria-label="下一页发送记录" disabled={loading || page >= totalPages} onClick={() => onPageChange(page + 1)}><ChevronRight aria-hidden="true" /></Button>
          </div>
        </nav>}
      </section>

      <Dialog open={Boolean(selectedItem)} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent onCloseAutoFocus={event => {
          event.preventDefault()
          if (detailTrigger.current?.offsetParent) detailTrigger.current.focus()
        }} className="max-h-[90dvh] max-w-[min(56rem,calc(100%-1rem))] overflow-y-auto p-4 sm:p-6">
          {selectedItem && (
            <>
              <DialogHeader>
                <div className="flex flex-col gap-3 pr-8 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 space-y-1">
                    <DialogTitle className="break-words [overflow-wrap:anywhere]">{selectedItem.subject}</DialogTitle>
                    <DialogDescription>
                      {formatDateTime(selectedItem.createdAt)} · {selectedItem.sentBy}
                    </DialogDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (onUseAsTemplate(selectedItem)) setSelectedItem(null)
                    }}
                    className="shrink-0"
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    用作写信模板
                  </Button>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">发件人</p>
                    <p className="mt-1 break-all text-sm">{selectedItem.sender}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">收件人</p>
                    <p className="mt-1 break-all text-sm">{selectedItem.recipients.join(', ')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">正文格式</p>
                    <p className="mt-1 text-sm">{selectedItem.messageMode === 'html' ? 'HTML' : 'EditorJS'}</p>
                  </div>
                  {selectedItem.requestId && <div>
                    <p className="text-xs text-muted-foreground">服务请求编号</p>
                    <p className="mt-1 break-all font-mono text-xs">{selectedItem.requestId}</p>
                  </div>}
                </div>

                {selectedItem.attachments.length > 0 && (
                  <div className="rounded-lg border bg-muted/10 p-4">
                    <p className="text-xs text-muted-foreground">附件</p>
                    <div className="mt-3 space-y-2">
                      {selectedItem.attachments.map((attachment) => (
                        <div key={attachment.id} className="flex items-center gap-2 text-sm">
                          <Paperclip className="h-4 w-4 text-muted-foreground" />
                          <span className="min-w-0 truncate">{attachment.filename}</span>
                          <span className="shrink-0 text-muted-foreground">{formatFileSize(attachment.size)}</span>
                          {attachment.canDownload ? (
                            <Button asChild variant="outline" size="sm" className="ml-auto shrink-0">
                              <a href={`/api/admin/email/attachments/${attachment.id}/download`}>
                                <Download className="mr-2 h-4 w-4" />
                                下载
                              </a>
                            </Button>
                          ) : (
                            <span className="ml-auto shrink-0 rounded-md border bg-muted px-2 py-1 text-xs text-muted-foreground">
                              仅保留附件信息
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedItem.htmlBody?.trim() ? (
                  <>
                    <iframe
                      title={`邮件正文 · ${selectedItem.subject}`}
                      srcDoc={selectedItem.htmlBody}
                      sandbox=""
                      referrerPolicy="no-referrer"
                      className="block h-[min(60dvh,32.5rem)] min-h-48 w-full rounded-lg border bg-white"
                    />
                    <details className="group rounded-lg border">
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-muted-foreground focus-visible:outline-ring">
                        <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" aria-hidden="true" />
                        查看 HTML 源码
                      </summary>
                      <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all border-t bg-muted/20 p-3 font-mono text-xs leading-5">{selectedItem.htmlBody}</pre>
                    </details>
                  </>
                ) : selectedItem.textBody?.trim() ? (
                  <div dir="auto" className="whitespace-pre-wrap rounded-lg border p-4 text-sm leading-6 [overflow-wrap:anywhere]">{selectedItem.textBody}</div>
                ) : (
                  <p className="rounded-lg border p-4 text-sm text-muted-foreground">这条发送记录没有保存邮件正文。</p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.round((bytes / 1024) * 10) / 10}KB`
  }

  return `${Math.round((bytes / 1024 / 1024) * 10) / 10}MB`
}
