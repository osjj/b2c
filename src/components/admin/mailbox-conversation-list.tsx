'use client'

import { useRef, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Globe2, Inbox, Loader2, Mail, MailOpen, Paperclip, RefreshCw, Search, X } from 'lucide-react'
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

function contactInitials(address: string | undefined) {
  const localPart = address?.split('@')[0] ?? ''
  const words = localPart.split(/[.\s_+-]+/).filter(Boolean)
  return words.slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase()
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
    <section aria-label="邮件会话列表" className={cn('min-h-0 min-w-0 flex-col bg-white dark:bg-card @3xl:flex @3xl:border-r @3xl:border-slate-200 dark:@3xl:border-slate-700', selection ? 'hidden' : 'flex')}>
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-card">
        <form role="search" aria-label="搜索邮件会话" className="flex min-w-0 flex-1 items-center rounded-lg border border-slate-200 bg-slate-50 pl-1 transition-colors focus-within:border-[#245cca] focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:bg-slate-950" onSubmit={(event) => { event.preventDefault(); onSearch(input.trim()) }}>
          <Button type="submit" size="icon-sm" variant="ghost" aria-label="搜索会话" className="text-slate-500 hover:bg-blue-100 hover:text-[#245cca] dark:text-slate-400 dark:hover:bg-blue-950 dark:hover:text-blue-200"><Search aria-hidden="true" /></Button>
          <Input id="mailbox-search" ref={inputRef} aria-label="搜索主题、联系人、正文或附件" placeholder="搜索主题、联系人、正文或附件" value={input} maxLength={200} onChange={(event) => setInput(event.target.value)} className="h-9 min-w-0 flex-1 border-0 bg-transparent px-1.5 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent" />
          {(input || search) && <Button type="button" size="icon-sm" variant="ghost" aria-label="清空搜索" onClick={clear} className="text-slate-400 hover:text-slate-700"><X aria-hidden="true" /></Button>}
        </form>
        <Button type="button" size="icon-sm" variant="ghost" aria-label="刷新列表" title="刷新列表" disabled={loading} onClick={onRefresh} className="text-slate-500 hover:bg-blue-50 hover:text-[#245cca] dark:text-slate-400 dark:hover:bg-blue-950 dark:hover:text-blue-200"><RefreshCw aria-hidden="true" className={loading ? 'animate-spin motion-reduce:animate-none' : ''} /></Button>
      </div>
      <div aria-busy={loading} className="min-h-0 flex-1 overflow-y-auto">
        {error && <div role="alert" className="space-y-2 p-4 text-sm"><p className="text-destructive">{error}</p><Button type="button" variant="outline" size="sm" onClick={onRefresh}>重新加载列表</Button></div>}
        {!data && loading && <p role="status" className="flex items-center gap-2 p-4 text-sm text-slate-500 dark:text-slate-400"><Loader2 className="size-4 animate-spin text-[#245cca] motion-reduce:animate-none dark:text-blue-300" aria-hidden="true" />正在加载会话…</p>}
        {data && visibleThreads.length === 0 && !error && <div className="flex flex-col items-center gap-2 px-3 py-12 text-center">
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-slate-100 text-[#425c78] dark:bg-slate-800 dark:text-blue-200"><Inbox className="size-5" strokeWidth={1.6} aria-hidden="true" /></span>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{search ? '没有找到匹配的会话' : unreadOnly ? '暂无未读会话' : '暂无邮件会话'}</p>
          {search ? <Button type="button" variant="link" size="sm" className="text-[#245cca] dark:text-blue-300" onClick={clear}>清除搜索条件</Button> : !unreadOnly && <p className="text-xs text-slate-500 dark:text-slate-400">{data.status.configured ? '同步邮件后，会话将出现在这里。' : '请打开邮箱连接，查看收信配置。'}</p>}
        </div>}
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {visibleThreads.map((thread) => {
            const contacts = thread.participants.filter((address) => !ownAddresses.has(address.toLowerCase()))
            const isSelfRfqNotice = contacts.length === 0 && thread.latestDirection === 'OUTBOUND' && /\[RFQ\b|quote request/i.test(thread.subject)
            const visibleContacts = contacts.length ? contacts : thread.participants
            const participants = visibleContacts.join('、')
            const initials = contactInitials(visibleContacts[0])
            const outgoing = thread.latestDirection === 'OUTBOUND'
            const StatusIcon = isSelfRfqNotice ? Globe2 : outgoing ? ArrowUpRight : ArrowDownLeft
            const date = formatMailboxDate(thread.latestAt)
            const [day, time] = date.split(' ')
            const hasDraft = Boolean(draftThreads?.has(thread.threadKey))
            const isMarking = Boolean(marking?.has(thread.threadKey))
            return (
              <li key={thread.threadKey} className="group relative">
                <button type="button" aria-current={selection === thread.threadKey} onClick={(event) => onSelect(thread.threadKey, event.currentTarget)}
                  className={cn(
                    'flex w-full min-w-0 items-start gap-2.5 border-l-[3px] border-transparent py-3.5 pr-3 pl-2.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500 aria-[current=true]:border-[#245cca] aria-[current=true]:bg-[#edf3ff] dark:hover:bg-slate-800 dark:aria-[current=true]:border-blue-400 dark:aria-[current=true]:bg-blue-950/50',
                    thread.unread && 'bg-[#f8faff] dark:bg-blue-950/15',
                  )}>
                  <span className={cn('relative mt-0.5 grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-semibold', thread.unread ? 'bg-[#dce8ff] text-[#244fa4] dark:bg-blue-900 dark:text-blue-100' : 'bg-slate-100 text-[#47617c] dark:bg-slate-800 dark:text-slate-300')}>
                    <span aria-hidden="true">{isSelfRfqNotice ? <Globe2 className="size-4" /> : initials || <Mail className="size-4" />}</span>
                    {thread.unread && <span role="img" aria-label="未读" className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-white bg-[#245cca] dark:border-slate-900 dark:bg-blue-400" />}
                  </span>
                  <span className="block min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300" title={participants}>{participants || '未知联系人'}</span>
                      <time className="shrink-0 text-[11px] tabular-nums text-slate-500 dark:text-slate-400" dateTime={thread.latestAt} title={`${date}（北京时间）`}>{day === today ? time : day}</time>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5">
                      <span className={cn('min-w-0 truncate text-sm leading-5 text-[#122c49] dark:text-slate-100', thread.unread ? 'font-bold' : 'font-medium')} title={thread.subject}>{thread.subject || '（无主题）'}</span>
                      {thread.messageCount > 1 && <span className="shrink-0 rounded bg-slate-100 px-1.5 text-[10px] leading-4 font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300" aria-label={`${thread.messageCount} 封邮件`}>{thread.messageCount}</span>}
                    </span>
                    {thread.preview && <span className="mt-0.5 block truncate text-xs leading-5 text-slate-500 dark:text-slate-400">{thread.preview}</span>}
                    <span className={cn('mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-4', thread.hasInbound && onToggleRead && 'pr-8')}>
                      <span className={cn('inline-flex items-center gap-0.5 font-medium', isSelfRfqNotice || !outgoing ? 'text-[#245cca] dark:text-blue-300' : 'text-slate-600 dark:text-slate-300')}>
                        <StatusIcon className="size-3" aria-hidden="true" />{isSelfRfqNotice ? '网站询盘' : outgoing ? '已回复' : '待回复'}
                      </span>
                      {hasDraft && <span className="rounded bg-amber-100 px-1.5 font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">草稿</span>}
                      {thread.hasAttachments && <span className="text-slate-500 dark:text-slate-400" title="包含附件" aria-label="包含附件" role="img"><Paperclip className="size-3" aria-hidden="true" /></span>}
                    </span>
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
                    className="absolute right-2 bottom-1.5 text-slate-500 transition-opacity hover:bg-blue-100 hover:text-[#245cca] pointer-fine:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 dark:text-slate-400 dark:hover:bg-blue-900 dark:hover:text-blue-100"
                  >
                    {thread.unread ? <MailOpen className="size-3.5" aria-hidden="true" /> : <Mail className="size-3.5" aria-hidden="true" />}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      {data && <nav aria-label="会话分页" className="flex items-center justify-between gap-1 border-t border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900/60">
        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{data.total} 个会话{data.totalPages > 1 && ` · ${data.page} / ${data.totalPages} 页`}</span>
        <div className="flex"><Button type="button" size="icon-sm" variant="ghost" disabled={loading || data.page <= 1} aria-label="上一页会话" onClick={() => onPage(data.page - 1)} className="text-slate-600 hover:bg-blue-100 hover:text-[#245cca] dark:text-slate-300 dark:hover:bg-blue-950 dark:hover:text-blue-200"><ChevronLeft aria-hidden="true" /></Button>
          <Button type="button" size="icon-sm" variant="ghost" disabled={loading || data.page >= data.totalPages} aria-label="下一页会话" onClick={() => onPage(data.page + 1)} className="text-slate-600 hover:bg-blue-100 hover:text-[#245cca] dark:text-slate-300 dark:hover:bg-blue-950 dark:hover:text-blue-200"><ChevronRight aria-hidden="true" /></Button></div>
      </nav>}
    </section>
  )
}
