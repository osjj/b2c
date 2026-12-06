'use client'

import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, Download, Loader2, Paperclip, RefreshCw, Reply, Search, Send, X } from 'lucide-react'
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

const sourceAppearance = {
  manual: { icon: Send, tone: 'bg-blue-50 text-[#245cca] dark:bg-blue-950 dark:text-blue-300' },
  reply: { icon: Reply, tone: 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300' },
  synced: { icon: RefreshCw, tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
} satisfies Record<AdminSentHistoryItem['source'], { icon: typeof Send; tone: string }>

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
    <form role="search" aria-label="搜索发送记录" className="flex w-full min-w-0 items-center rounded-lg border border-slate-200 bg-white pr-0.5 transition-colors focus-within:border-[#245cca] focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-900"
      onSubmit={event => { event.preventDefault(); const value = input.trim(); setInput(value); onSearch(value) }}>
      <Input ref={inputRef} type="text" autoComplete="off" spellCheck={false} maxLength={254}
        aria-label="搜索客户邮箱或主题" placeholder="搜索客户邮箱或主题" value={input} onChange={event => setInput(event.target.value)}
        className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2.5 shadow-none focus-visible:ring-0" />
      {(input || query) && <Button type="button" variant="ghost" size="icon-sm" aria-label="清空邮箱搜索"
        onClick={() => { setInput(''); onSearch(''); inputRef.current?.focus() }} className="text-slate-400 hover:text-slate-700"><X aria-hidden="true" /></Button>}
      <Button type="submit" variant="ghost" size="icon-sm" aria-label="搜索发送记录" className="text-[#245cca] hover:bg-blue-50 hover:text-blue-800 dark:text-blue-300 dark:hover:bg-slate-800"><Search aria-hidden="true" /></Button>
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
      <section aria-label="发送记录" className="@container min-w-0 bg-white dark:bg-slate-900">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-slate-200 bg-slate-50/70 px-4 py-4 dark:border-slate-700 dark:bg-slate-900 @lg:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-[#122c49] dark:text-slate-50">已发邮件</h2>
              {!loading && <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">共 {total} 封</span>}
            </div>
            {onSourceChange && (
              <div role="group" aria-label="按发送来源筛选" className="flex max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950/50">
                {sourceFilters.map((filter) => (
                  <Button
                    key={filter.id}
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-pressed={source === filter.id}
                    disabled={loading}
                    onClick={() => onSourceChange(filter.id)}
                    className={`h-7 px-2 text-xs transition-colors @lg:px-2.5 ${
                      source === filter.id
                        ? 'bg-[#122c49] font-medium text-white hover:bg-[#193d61] hover:text-white dark:bg-blue-200 dark:text-slate-950 dark:hover:bg-blue-100'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#122c49] dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {filter.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className="flex w-full min-w-0 items-center gap-1.5 @xl:ml-auto @xl:w-64">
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
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-4 py-6 text-center">
              <span className="grid size-14 place-items-center rounded-2xl border border-blue-100 bg-blue-50 text-[#245cca] dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300"><Send className="size-6" strokeWidth={1.6} aria-hidden="true" /></span>
              <p className="break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">
                {query ? `没有找到与「${query}」匹配的发送记录。` : source !== 'all' ? `暂无「${sourceLabels[source]}」记录。` : '暂无发送记录'}
              </p>
              {hasFilters && <Button type="button" variant="outline" size="sm" onClick={() => { onSearch(''); onSourceChange?.('all') }}>查看全部发送记录</Button>}
            </div>
          )}
          {items.length > 0 && <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => {
              const { icon: SourceIcon, tone } = sourceAppearance[item.source]
              return (
                <li key={item.source + ':' + item.id}>
                  <button id={`sent-history-${item.source}-${item.id}`} type="button" disabled={loading} onClick={event => {
                    if (item.source === 'manual') {
                      detailTrigger.current = event.currentTarget
                      setSelectedItem(item.manual)
                    } else onOpenThread(item.threadKey, item.id)
                  }}
                    className="group grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 px-4 py-3.5 text-left transition-colors hover:bg-blue-50/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-slate-800/60 @xl:grid-cols-[6rem_minmax(0,1fr)_auto] @xl:gap-x-4 @xl:px-6">
                    <span className={`inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold leading-tight @xl:row-span-2 @xl:self-start ${tone}`}>
                      <SourceIcon className="size-3.5" aria-hidden="true" />{sourceLabels[item.source]}
                    </span>
                    <time dateTime={item.sentAt} className="justify-self-end text-[11px] tabular-nums text-slate-500 dark:text-slate-400 @xl:col-start-3 @xl:row-start-1">{formatDateTime(item.sentAt)}</time>
                    <span className="col-span-2 flex min-w-0 flex-col gap-1 @xl:col-span-1 @xl:col-start-2 @xl:row-span-2 @xl:row-start-1">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="min-w-0 truncate text-sm font-semibold text-[#122c49] group-hover:text-[#245cca] dark:text-slate-100 dark:group-hover:text-blue-300">{item.subject || '（无主题）'}</span>
                        {item.attachmentCount > 0 && <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400" aria-label={`${item.attachmentCount} 个附件`}>
                          <Paperclip className="size-3" aria-hidden="true" />{item.attachmentCount}
                        </span>}
                      </span>
                      <span className="block truncate text-xs text-slate-600 dark:text-slate-300" title={item.to.join(', ')}>收件人 · {item.to.join(', ') || '未提供'}</span>
                      {item.cc.length > 0 && <span className="block truncate text-xs text-slate-500 dark:text-slate-400" title={item.cc.join(', ')}>抄送 · {item.cc.join(', ')}</span>}
                      {item.previewText && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.previewText}</span>}
                    </span>
                    <span className="sr-only items-center justify-self-end gap-1 text-xs font-medium text-[#245cca] dark:text-blue-300 @xl:not-sr-only @xl:col-start-3 @xl:row-start-2 @xl:flex">
                      {item.source === 'manual' ? '查看详情' : '查看会话'}
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              )
            })}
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
        }} className="max-h-[90dvh] max-w-[min(56rem,calc(100%-1rem))] overflow-y-auto rounded-2xl border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:p-6">
          {selectedItem && (
            <>
              <DialogHeader>
                <div className="flex flex-col gap-3 pr-8 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 space-y-2 text-left">
                    <DialogTitle className="break-words leading-snug text-[#122c49] [overflow-wrap:anywhere] dark:text-slate-50">{selectedItem.subject || '（无主题）'}</DialogTitle>
                    <DialogDescription className="break-words text-xs [overflow-wrap:anywhere]">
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
                    className="w-fit shrink-0 border-blue-200 bg-blue-50 text-[#245cca] hover:bg-blue-100 hover:text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300"
                  >
                    <Copy className="size-4" aria-hidden="true" />
                    用作写信模板
                  </Button>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid gap-x-5 gap-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60 md:grid-cols-2">
                  <div>
                    <p className="text-xs text-muted-foreground">发件人</p>
                    <p className="mt-1 break-all text-sm">{selectedItem.sender}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">收件人</p>
                    <p className="mt-1 break-all text-sm">{selectedItem.recipients.join(', ')}</p>
                  </div>
                  {selectedItem.cc.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground">抄送</p>
                      <p className="mt-1 break-all text-sm">{selectedItem.cc.join(', ')}</p>
                    </div>
                  )}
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
