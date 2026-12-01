'use client'

import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CornerUpRight, Inbox, Loader2, Mail, MailOpen, Paperclip, RefreshCw, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { MailboxThread } from '@/lib/mailbox/types'
import { formatMailboxDate, type MailboxListData } from './mailbox-client'

interface MailboxConversationListProps {
  data?: MailboxListData
  threads?: MailboxThread[]
  error?: string
  loading: boolean
  unreadOnly: boolean
  search: string
  selection: string | null
  draftThreads?: ReadonlySet<string>
  marking?: ReadonlySet<string>
  onSelect: (threadKey: string, trigger: HTMLButtonElement) => void
  onToggleRead?: (threadKey: string, nextRead: boolean) => void
  onSearch: (value: string) => void
  onPage: (page: number) => void
  onRefresh: () => void
}

export function MailboxConversationList({
  data, threads, error, loading, unreadOnly, search, selection, draftThreads, marking,
  onSelect, onToggleRead, onSearch, onPage, onRefresh,
}: MailboxConversationListProps) {
  const [input, setInput] = useState(search)
  const inputRef = useRef<HTMLInputElement>(null)
  const ownAddresses = new Set(data?.status.ownAddresses.map((address) => address.toLowerCase()))
  const today = formatMailboxDate(new Date().toISOString()).split(' ')[0]
  const visibleThreads = threads ?? data?.threads ?? []

  function clear() {
    setInput('')
    onSearch('')
    inputRef.current?.focus()
  }

  return (
    <section aria-label="邮件会话列表" className={cn('min-h-0 min-w-0 flex-col bg-white dark:bg-card @3xl:flex @3xl:border-r @3xl:border-sky-100 dark:@3xl:border-border', selection ? 'hidden' : 'flex')}>
      <div className="flex items-center gap-1.5 border-b border-slate-200/80 bg-slate-50/70 p-3 dark:border-border dark:bg-slate-900/40">
        <form role="search" aria-label="搜索邮件会话" className="flex min-w-0 flex-1 items-center rounded-lg border border-slate-200/90 bg-white transition-colors focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-400/25 dark:border-border dark:bg-background" onSubmit={(event) => { event.preventDefault(); onSearch(input.trim()) }}>
          <Input id="mailbox-search" ref={inputRef} aria-label="搜索主题、联系人、正文或附件" placeholder="搜索主题、联系人、正文或附件" value={input} maxLength={200} onChange={(event) => setInput(event.target.value)} className="h-9 min-w-0 flex-1 border-0 bg-transparent px-2.5 text-sm shadow-none focus-visible:ring-0" />
          {(input || search) && <Button type="button" size="icon-sm" variant="ghost" aria-label="清空搜索" onClick={clear} className="text-slate-400 hover:text-slate-700"><X aria-hidden="true" /></Button>}
          <Button type="submit" size="icon-sm" variant="ghost" aria-label="搜索会话" className="text-sky-600 hover:bg-sky-50 hover:text-sky-700 dark:text-sky-400"><Search aria-hidden="true" /></Button>
        </form>
        <Button type="button" size="icon-sm" variant="ghost" aria-label="刷新列表" title="刷新列表" disabled={loading} onClick={onRefresh} className="text-slate-500 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400"><RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : ''} /></Button>
      </div>
      <div aria-busy={loading} className="min-h-0 flex-1 overflow-y-auto">
        {error && <div role="alert" className="space-y-2 p-4 text-sm"><p className="text-destructive">{error}</p><Button type="button" variant="outline" size="sm" onClick={onRefresh}>重新加载列表</Button></div>}
        {!data && loading && <p role="status" className="flex items-center gap-2 p-4 text-sm text-slate-500"><Loader2 className="size-4 animate-spin text-sky-600" aria-hidden="true" />正在加载会话…</p>}
        {data && visibleThreads.length === 0 && !error && <div className="flex flex-col items-center gap-2 px-3 py-12 text-center">
          <Inbox className="mb-1 size-7 text-sky-400" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{search ? '没有找到匹配的会话' : unreadOnly ? '暂无未读会话' : '暂无邮件会话'}</p>
          {search ? <Button type="button" variant="link" size="sm" className="text-sky-600" onClick={clear}>清除搜索条件</Button> : !unreadOnly && <p className="text-xs text-slate-500">{data.status.configured ? '同步邮件后，会话将出现在这里。' : '请打开邮箱连接，查看收信配置。'}</p>}
        </div>}
        <ul className="divide-y divide-slate-100 dark:divide-border">
          {visibleThreads.map((thread) => {
            const contacts = thread.participants.filter((address) => !ownAddresses.has(address.toLowerCase()))
            const isSelfRfqNotice = contacts.length === 0 && thread.latestDirection === 'OUTBOUND' && /\[RFQ\b|quote request/i.test(thread.subject)
            const participants = (contacts.length ? contacts : thread.participants).join('、')
            const date = formatMailboxDate(thread.latestAt)
            const [day, time] = date.split(' ')
            const hasDraft = Boolean(draftThreads?.has(thread.threadKey))
            const isMarking = Boolean(marking?.has(thread.threadKey))
            return (
              <li key={thread.threadKey} className="group relative">
                <button type="button" aria-current={selection === thread.threadKey} onClick={(event) => onSelect(thread.threadKey, event.currentTarget)}
                  className={cn(
                    'block w-full min-w-0 border-l-[3px] border-transparent px-3.5 py-3.5 text-left transition-colors hover:bg-sky-50/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-500 aria-[current=true]:border-sky-500 aria-[current=true]:bg-sky-50/90 dark:hover:bg-sky-950/30 dark:aria-[current=true]:border-sky-400 dark:aria-[current=true]:bg-sky-950/50',
                    thread.unread && 'bg-sky-50/25 dark:bg-sky-950/20',
                    thread.hasInbound && onToggleRead && 'pr-10',
                  )}>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      {thread.unread && <span role="img" aria-label="未读" className="size-2 shrink-0 rounded-full bg-sky-500 ring-2 ring-sky-500/20 dark:bg-sky-400" />}
                      <span className={cn('truncate text-sm', thread.unread ? 'font-bold text-slate-950 dark:text-white' : 'font-semibold text-slate-800 dark:text-slate-100')} title={participants}>{participants || '未知联系人'}</span>
                    </span>
                    <time className="shrink-0 text-[11px] tabular-nums text-slate-400 dark:text-slate-500" dateTime={thread.latestAt} title={`${date}（北京时间）`}>{day === today ? time : day}</time>
                  </span>
                  <span className="mt-1 flex items-center gap-1.5">
                    <span className={cn('min-w-0 truncate text-sm', thread.unread ? 'font-semibold text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300')}>{thread.subject || '（无主题）'}</span>
                    {thread.messageCount > 1 && <span className="shrink-0 rounded-full bg-sky-100/80 px-1.5 py-0.2 text-[11px] font-medium tabular-nums text-sky-700 dark:bg-sky-900/60 dark:text-sky-300" aria-label={`${thread.messageCount} 封邮件`}>{thread.messageCount}</span>}
                  </span>
                  <span className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[11px]">
                    {isSelfRfqNotice ? (
                      <span className="inline-flex shrink-0 items-center rounded-md border border-indigo-200/90 bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300">
                        网站询盘
                      </span>
                    ) : thread.latestDirection === 'OUTBOUND' ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-emerald-200/80 bg-emerald-50/90 px-1.5 py-0.5 font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CornerUpRight className="size-2.5" aria-hidden="true" />已回复
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center rounded-md border border-amber-200/90 bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                        待回复
                      </span>
                    )}
                    {hasDraft && <span className="inline-flex shrink-0 items-center rounded-md border border-orange-200/90 bg-orange-50 px-1.5 py-0.5 font-medium text-orange-700 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-300">草稿</span>}
                    {thread.hasAttachments && <span className="inline-flex shrink-0 items-center text-sky-600 dark:text-sky-400" title="包含附件" aria-label="包含附件"><Paperclip className="size-3" aria-hidden="true" /></span>}
                    {thread.preview && <span className="min-w-0 truncate text-xs text-slate-500 dark:text-slate-400">{thread.preview}</span>}
                  </span>
                </button>
                {thread.hasInbound && onToggleRead && (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={isMarking}
                    aria-label={thread.unread ? '标为已读' : '标为未读'}
                    title={thread.unread ? '标为已读' : '标为未读'}
                    onClick={() => onToggleRead(thread.threadKey, thread.unread)}
                    className="absolute right-1.5 top-2.5 text-slate-400 opacity-0 transition-opacity hover:bg-sky-100/80 hover:text-sky-700 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
                  >
                    {thread.unread ? <MailOpen className="size-3.5" aria-hidden="true" /> : <Mail className="size-3.5" aria-hidden="true" />}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      {data && <nav aria-label="会话分页" className="flex items-center justify-between gap-1 border-t border-slate-200/80 bg-slate-50/60 px-3 py-2 dark:border-border dark:bg-slate-900/40">
        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{data.total} 个会话{data.totalPages > 1 && ` · ${data.page} / ${data.totalPages} 页`}</span>
        <div className="flex"><Button type="button" size="icon-sm" variant="ghost" disabled={loading || data.page <= 1} aria-label="上一页会话" onClick={() => onPage(data.page - 1)} className="text-slate-600 hover:bg-sky-50 hover:text-sky-700"><ChevronLeft aria-hidden="true" /></Button>
          <Button type="button" size="icon-sm" variant="ghost" disabled={loading || data.page >= data.totalPages} aria-label="下一页会话" onClick={() => onPage(data.page + 1)} className="text-slate-600 hover:bg-sky-50 hover:text-sky-700"><ChevronRight aria-hidden="true" /></Button></div>
      </nav>}
    </section>
  )
}
