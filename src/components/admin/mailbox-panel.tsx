'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, AtSign, CheckCheck, Clock3, Inbox, Loader2, Mail, MailOpen, MessagesSquare, RefreshCw, Reply, Send } from 'lucide-react'
import type { ZodType } from 'zod'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { adminSentHistoryPageSchema, sentHistorySourceFilterSchema, type AdminSentHistorySourceFilter } from '@/lib/admin-sent-history-types'
import type { AdminEmailHistoryItem } from '@/lib/admin-email-store'
import { EmailHistoryTable } from './email-history-table'
import type { MailboxMessage as Message, MailboxThread } from '@/lib/mailbox/types'
import { formatMailboxDate, mailboxDetailSchema, mailboxErrorMessage, mailboxListSchema, mailboxReadStateSchema, mailboxRequest, mailboxSyncSchema } from './mailbox-client'
import { MailboxConnectionDialog } from './mailbox-connection-dialog'
import { MailboxConversationList } from './mailbox-conversation-list'
import { subscribeMailboxDraftRegistry } from './mailbox-draft-cache'
import { MailboxMessage } from './mailbox-message'
import { MailboxReplyForm, type MailboxDraftCache, type MailboxReplyFormHandle } from './mailbox-reply-form'

type SelectedReply = { parentId: string; mode: 'reply' | 'replyAll' }
const views = [
  { id: 'mailbox', name: '邮件会话', icon: Inbox },
  { id: 'unread', name: '未读', icon: Mail },
  { id: 'history', name: '发送记录', icon: Send },
] as const
export type MailView = typeof views[number]['id']

interface MailboxPanelProps {
  defaultSender: string
  view: MailView
  onViewChange: (view: MailView) => void
  visible: boolean
  headerActions: ReactNode
  onUseAsTemplate: (item: AdminEmailHistoryItem) => boolean
}

function useMailboxQuery<T>(url: string | null, schema: ZodType<T>, revision: number) {
  const [lastSuccess, setLastSuccess] = useState<{ url: string; revision: number; data: T }>()
  const [lastFailure, setLastFailure] = useState<{ url: string; revision: number; error: string }>()

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    mailboxRequest(url, schema, { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) {
        setLastSuccess({ url, revision, data })
        setLastFailure(undefined)
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setLastFailure({ url, revision, error: mailboxErrorMessage(error) })
    })
    return () => controller.abort()
  }, [url, schema, revision])

  const error = lastFailure?.url === url && lastFailure.revision === revision ? lastFailure.error : undefined
  return {
    data: lastSuccess?.url === url ? lastSuccess.data : undefined,
    latest: lastSuccess?.data,
    loading: !!url && !error && (lastSuccess?.url !== url || lastSuccess.revision !== revision),
    error,
  }
}

export function MailboxPanel({ defaultSender, headerActions, view, onViewChange, visible, onUseAsTemplate }: MailboxPanelProps) {
  const showHistory = view === 'history'
  const params = useSearchParams()
  const historyQuery = params.get('q') || ''
  const parsedHistorySource = sentHistorySourceFilterSchema.safeParse(params.get('source'))
  const historySource: AdminSentHistorySourceFilter = parsedHistorySource.success ? parsedHistorySource.data : 'all'
  const historyPage = Math.min(100000, Math.max(1, Math.floor(Number(params.get('page')) || 1)))
  const historyThread = showHistory ? params.get('thread') : null
  const targetMessage = historyThread ? params.get('message') : null
  const unreadOnly = view === 'unread'
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const [detailRevision, setDetailRevision] = useState(0)
  const [inboxThread, setSelectedThread] = useState<string | null>(null)
  const [retainedUnreadThread, setRetainedUnreadThread] = useState<MailboxThread | null>(null)
  const selectedThread = showHistory ? historyThread : inboxThread
  const [selectedReply, setSelectedReply] = useState<SelectedReply | null>(null)
  const [resumeParents, setResumeParents] = useState<Record<string, string>>({})
  const [showEarlier, setShowEarlier] = useState(false)
  const [draftCache] = useState<MailboxDraftCache>(() => new Map())
  const draftSignature = useSyncExternalStore(
    (listener) => subscribeMailboxDraftRegistry(draftCache, listener),
    () => {
      const keys: string[] = []
      for (const draft of draftCache.values()) {
        if (draft.threadKey && draft.status !== 'sent' && (draft.text.trim() || draft.attachments.length > 0)) {
          keys.push(draft.threadKey)
        }
      }
      return keys.sort().join(',')
    },
    () => '',
  )
  const draftThreads = useMemo(() => new Set(draftSignature ? draftSignature.split(',') : []), [draftSignature])
  const [chosenSince, setChosenSince] = useState<string>()
  const [syncing, setSyncing] = useState(false)
  const [syncNotice, setSyncNotice] = useState('')
  const [syncError, setSyncError] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [markAllOpen, setMarkAllOpen] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)
  const syncBusy = useRef(false)
  const threadTrigger = useRef<HTMLButtonElement | null>(null)
  const historyTrigger = useRef<HTMLElement | null>(null)
  const targetArticle = useRef<HTMLDivElement>(null)
  const scrolledTarget = useRef<string | null>(null)
  const listScrollPosition = useRef(0)
  const replyTrigger = useRef<HTMLElement | null>(null)
  const readerHeading = useRef<HTMLHeadingElement>(null)
  const readerBody = useRef<HTMLDivElement>(null)
  const replyFormRef = useRef<MailboxReplyFormHandle>(null)
  const pendingReply = useRef<{ parentId: string; mode?: SelectedReply['mode'] } | null>(null)
  const readOnOpen = useRef<string | null>(null)
  const readRequests = useRef(new Set<string>())
  const [marking, setMarking] = useState<ReadonlySet<string>>(() => new Set())
  const [readError, setReadError] = useState<{ threadKey: string; message: string } | null>(null)

  const query = new URLSearchParams({ page: String(page), search })
  if (unreadOnly) query.set('unread', '1')
  const list = useMailboxQuery(`/api/admin/mailbox?${query}`, mailboxListSchema, revision)
  const historyFilters = new URLSearchParams({ page: String(historyPage), q: historyQuery, source: historySource })
  const history = useMailboxQuery(showHistory && visible ? `/api/admin/email/history?${historyFilters}` : null, adminSentHistoryPageSchema, revision)
  const targetQuery = targetMessage ? `?message=${encodeURIComponent(targetMessage)}` : ''
  const detail = useMailboxQuery(selectedThread ? `/api/admin/mailbox/threads/${encodeURIComponent(selectedThread)}${targetQuery}` : null, mailboxDetailSchema, revision + detailRevision)
  const earlierCount = detail.data?.messages.slice(0, -1).filter(message => message.id !== targetMessage).length || 0
  const status = list.latest?.status
  const since = chosenSince ?? status?.syncSince ?? ''
  const visibleThreads = useMemo(() => {
    const base = list.data?.threads ?? []
    if (!unreadOnly || !retainedUnreadThread || !selectedThread || retainedUnreadThread.threadKey !== selectedThread) return base
    if (base.some((thread) => thread.threadKey === retainedUnreadThread.threadKey)) return base
    return [{ ...retainedUnreadThread, unread: detail.data?.unread ?? false }, ...base]
  }, [list.data?.threads, unreadOnly, retainedUnreadThread, selectedThread, detail.data?.unread])
  const latestParent = detail.data?.messages.findLast((message) => message.direction === 'INBOUND' && message.messageId)
  const resumeParent = selectedThread && detail.data?.messages.find((message) => message.id === resumeParents[selectedThread])
  const quickReplyParent = resumeParent || latestParent
  const replyParent = selectedReply && detail.data?.messages.find((message) => message.id === selectedReply.parentId)
  const subject = list.data?.threads.find((thread) => thread.threadKey === selectedThread)?.subject || detail.data?.messages.at(-1)?.subject
  const canSync = !!status?.configured && !!since && since <= new Date().toISOString().slice(0, 10)

  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  const markThread = useCallback(async (threadKey: string, isRead: boolean, readThrough?: string) => {
    if (readRequests.current.has(threadKey)) return
    readRequests.current.add(threadKey)
    setMarking(new Set(readRequests.current))
    setReadError(null)
    try {
      await mailboxRequest('/api/admin/mailbox/read', mailboxReadStateSchema, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadKey, isRead, readThrough }),
      })
      refresh()
    } catch (error) {
      setReadError({ threadKey, message: mailboxErrorMessage(error) })
    } finally {
      readRequests.current.delete(threadKey)
      setMarking(new Set(readRequests.current))
    }
  }, [refresh])

  useEffect(() => {
    if (!visible || showHistory || !selectedThread || marking.has(selectedThread) || readOnOpen.current !== selectedThread || !detail.data || detail.loading || detail.error) return
    // Consume the open action exactly once. A manual unread mark or a newer
    // import must survive subsequent refreshes while this thread stays open.
    readOnOpen.current = null
    if (detail.data.unread) void markThread(selectedThread, true, detail.data.readThrough)
  }, [visible, showHistory, selectedThread, detail.data, detail.loading, detail.error, marking, markThread])

  useEffect(() => {
    function protectDrafts(event: BeforeUnloadEvent) {
      for (const draft of draftCache.values()) {
        if (draft.status !== 'sent' && (draft.text || draft.attachments.length || draft.status === 'sending')) {
          event.preventDefault()
          event.returnValue = ''
          break
        }
      }
    }
    window.addEventListener('beforeunload', protectDrafts)
    return () => window.removeEventListener('beforeunload', protectDrafts)
  }, [draftCache])

  useEffect(() => {
    if (selectedThread) {
      readerHeading.current?.focus({ preventScroll: true })
      readerBody.current?.scrollTo({ top: 0 })
    }
  }, [selectedThread])

  useEffect(() => {
    if (!targetMessage) {
      scrolledTarget.current = null
      return
    }
    if (detail.data && targetArticle.current && scrolledTarget.current !== targetMessage) {
      scrolledTarget.current = targetMessage
      targetArticle.current.scrollIntoView({ block: 'nearest' })
    }
  }, [targetMessage, detail.data])

  useEffect(() => {
    if (!historyThread && showHistory && historyTrigger.current?.isConnected) {
      historyTrigger.current.focus({ preventScroll: true })
      window.scrollTo({ top: listScrollPosition.current, behavior: 'instant' })
      historyTrigger.current = null
    }
  }, [historyThread, showHistory])

  async function markAllRead() {
    if (markingAll) return
    setMarkingAll(true)
    setReadError(null)
    try {
      await mailboxRequest('/api/admin/mailbox/read', mailboxReadStateSchema, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      })
      setRetainedUnreadThread(null)
      setMarkAllOpen(false)
      refresh()
    } catch (error) {
      setReadError({ threadKey: selectedThread || 'all', message: mailboxErrorMessage(error) })
    } finally {
      setMarkingAll(false)
    }
  }

  function setHistoryFilters(q: string, nextPage: number, nextSource: AdminSentHistorySourceFilter = historySource) {
    const next = new URLSearchParams(params)
    next.set('view', 'history')
    if (q) next.set('q', q)
    else next.delete('q')
    if (nextSource !== 'all') next.set('source', nextSource)
    else next.delete('source')
    if (nextPage > 1) next.set('page', String(nextPage))
    else next.delete('page')
    window.history.replaceState(null, '', `?${next}`)
  }

  function openHistoryThread(threadKey: string, messageId: string) {
    const next = new URLSearchParams(params)
    next.set('view', 'history')
    next.set('thread', threadKey)
    next.set('message', messageId)
    historyTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    listScrollPosition.current = window.scrollY
    setShowEarlier(false)
    setSelectedReply(null)
    window.history.pushState({ fromSentHistory: true }, '', `?${next}`)
  }

  async function sync(overrideSince?: string) {
    const targetSince = overrideSince ?? since
    const canSyncTarget = !!status?.configured && !!targetSince && targetSince <= new Date().toISOString().slice(0, 10)
    if (syncBusy.current || !canSyncTarget) return
    syncBusy.current = true
    setSyncing(true)
    setSyncError('')
    setSyncNotice('')
    try {
      const result = await mailboxRequest('/api/admin/mailbox/sync', mailboxSyncSchema, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ since: targetSince }),
      })
      setHasMore(result.hasMore)
      setSyncNotice(`本批新增 ${result.imported} 封，跳过 ${result.skipped} 封。${result.hasMore ? '可继续同步下一批历史邮件。' : '所选日期范围已同步完成。'}`)
      refresh()
    } catch (error) {
      setSyncError(mailboxErrorMessage(error))
    } finally {
      syncBusy.current = false
      setSyncing(false)
    }
  }

  function cancelSelection() {
    readOnOpen.current = null
    setRetainedUnreadThread(null)
    setSelectedThread(null)
    setSelectedReply(null)
    pendingReply.current = null
  }

  function back() {
    cancelSelection()
    if (historyThread) {
      if (window.history.state?.fromSentHistory) window.history.back()
      else {
        const next = new URLSearchParams(params)
        next.delete('thread')
        next.delete('message')
        window.history.replaceState(null, '', `?${next}`)
      }
      return
    }
    requestAnimationFrame(() => {
      const target = threadTrigger.current?.isConnected ? threadTrigger.current : document.getElementById('mailbox-search')
      target?.focus({ preventScroll: true })
      window.scrollTo({ top: listScrollPosition.current, behavior: 'instant' })
    })
  }

  function selectReply(message: Message, mode?: SelectedReply['mode']) {
    replyTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (replyParent?.id === message.id && replyFormRef.current) {
      if (mode) replyFormRef.current.selectMode(mode)
      replyFormRef.current.focusBody()
      return
    }
    if (selectedThread) setResumeParents((previous) => ({ ...previous, [selectedThread]: message.id }))
    pendingReply.current = { parentId: message.id, mode }
    setSelectedReply({ parentId: message.id, mode: mode || 'reply' })
  }

  const connectReplyForm = useCallback((handle: MailboxReplyFormHandle | null) => {
    replyFormRef.current = handle
    const requested = pendingReply.current
    if (handle && requested && requested.parentId === replyParent?.id) {
      pendingReply.current = null
      if (requested.mode) handle.selectMode(requested.mode)
      handle.focusBody()
    }
  }, [replyParent?.id])

  function closeReply() {
    setSelectedReply(null)
    requestAnimationFrame(() => {
      const target = replyTrigger.current?.isConnected ? replyTrigger.current : readerHeading.current
      target?.focus()
    })
  }

  return (
    <div className="@container mx-auto w-full min-w-0 max-w-[100rem] space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-x-5 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 @lg:text-3xl">企业邮箱</h1>
          <p className="mt-1.5 inline-flex max-w-full items-center gap-1.5 break-all rounded-full border border-sky-200/80 bg-sky-50/80 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:border-sky-800/80 dark:bg-sky-950/50 dark:text-sky-300">
            <AtSign className="size-3.5 shrink-0 text-sky-500" aria-hidden="true" />{status?.defaultSender || defaultSender}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <MailboxConnectionDialog
            status={status}
            since={since}
            syncing={syncing}
            onDateChange={(value) => { setChosenSince(value); setHasMore(false); setSyncNotice(''); setSyncError('') }}
            onSyncWithDate={(value) => { void sync(value) }}
          />
          <Button type="button" variant="outline" disabled={syncing || !canSync} onClick={() => void sync()} aria-label={syncing ? '正在同步' : hasMore ? '继续同步下一批' : '同步邮件'} title={hasMore ? '继续同步下一批' : '同步邮件'}
            className="border-sky-200/90 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/80 hover:text-sky-800 dark:border-sky-900 dark:bg-card dark:text-slate-200 dark:hover:bg-sky-950/50">
            <RefreshCw className={cn('text-sky-600 dark:text-sky-400', syncing && 'animate-spin')} aria-hidden="true" /><span className="hidden @xs:inline">{syncing ? '同步中…' : hasMore ? '继续同步' : '同步邮件'}</span>
          </Button>
          {headerActions}
        </div>
      </header>
      {status && (!status.configured || !status.smtpConfigured) && <p role="status" className="rounded-lg border border-amber-200/90 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{!status.configured ? 'QQ 收信同步尚未配置。' : ''}{!status.smtpConfigured ? '发信服务尚未配置。' : ''}请打开「邮箱连接」查看详情。</p>}
      {syncNotice && <p role="status" className="rounded-lg border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">{syncNotice}</p>}
      {syncError && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">{syncError}</p>}

      <div className="min-w-0 overflow-clip rounded-xl border border-sky-200/75 bg-card shadow-sm shadow-sky-950/[0.04] dark:border-sky-900/60">
        <div className="flex min-w-0 items-center justify-between gap-2 border-b border-sky-100 bg-gradient-to-r from-sky-50/80 via-slate-50/60 to-white px-2.5 py-2 dark:border-sky-950 dark:from-sky-950/40 dark:via-slate-900/60 dark:to-card @lg:px-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="邮件管理视图">
            {views.map(({ id, name, icon: Icon }) => <Button key={id} type="button" size="sm" aria-pressed={id === view}
              variant="ghost"
              className={cn(
                'transition-colors',
                id === view
                  ? 'border border-sky-200/90 bg-sky-100/90 font-medium text-sky-800 shadow-xs hover:bg-sky-100 hover:text-sky-900 dark:border-sky-800 dark:bg-sky-900/60 dark:text-sky-100'
                  : 'border border-transparent text-slate-600 hover:bg-sky-50/80 hover:text-sky-800 dark:text-slate-300 dark:hover:bg-sky-950/40',
              )}
              onClick={() => {
                if (id === view) {
                  if (historyThread) back()
                  return
                }
                historyTrigger.current = null
                cancelSelection()
                setPage(1)
                onViewChange(id)
              }}>
              <Icon className={id === view ? 'text-sky-600 dark:text-sky-300' : 'text-slate-400 dark:text-slate-400'} aria-hidden="true" />{name}
              {id === 'unread' && !!list.latest?.unreadTotal && <span className="rounded-full bg-sky-600 px-1.5 py-0.2 text-[11px] font-semibold tabular-nums text-white dark:bg-sky-500">{list.latest.unreadTotal}</span>}
            </Button>)}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!showHistory && !!list.latest?.unreadTotal && (
              <Button type="button" size="sm" variant="ghost" disabled={markingAll} onClick={() => setMarkAllOpen(true)}
                className="text-sky-700 hover:bg-sky-100/70 hover:text-sky-900 dark:text-sky-300 dark:hover:bg-sky-950/50">
                <CheckCheck className="size-3.5" aria-hidden="true" />
                <span className="hidden @md:inline">全部标为已读</span>
              </Button>
            )}
            {!showHistory && status?.lastSyncedAt && <span className="hidden shrink-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 @3xl:inline-flex">
              <Clock3 className="size-3.5 text-sky-500/80" aria-hidden="true" />最近同步 {formatMailboxDate(status.lastSyncedAt)}（北京时间）
            </span>}
          </div>
        </div>
        <div hidden={showHistory && !historyThread}>
          <div className={cn('grid h-[clamp(24rem,calc(100dvh-13rem),64rem)] min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]', !historyThread && '@3xl:grid-cols-[minmax(16rem,32%)_minmax(0,1fr)]')}>
            {!historyThread && <MailboxConversationList data={list.data} threads={visibleThreads} error={list.error} loading={list.loading} unreadOnly={unreadOnly} search={search} selection={selectedThread}
              draftThreads={draftThreads} marking={marking}
              onSelect={(threadKey, trigger) => {
                threadTrigger.current = trigger
                readOnOpen.current = threadKey
                setDetailRevision((value) => value + 1)
                if (unreadOnly) {
                  const found = visibleThreads.find((thread) => thread.threadKey === threadKey) || null
                  setRetainedUnreadThread(found)
                } else {
                  setRetainedUnreadThread(null)
                }
                if (threadKey !== selectedThread) {
                  listScrollPosition.current = window.scrollY
                  setShowEarlier(false)
                  setSelectedReply(null)
                  pendingReply.current = null
                  setSelectedThread(threadKey)
                }
              }}
              onToggleRead={(threadKey, nextRead) => {
                if (threadKey === selectedThread) readOnOpen.current = null
                void markThread(threadKey, nextRead)
              }}
              onPage={(next) => { cancelSelection(); setPage(next) }}
              onSearch={(value) => { cancelSelection(); setSearch(value); setPage(1) }}
              onRefresh={refresh} />}

            <section aria-label="当前邮件会话" className={cn('min-h-0 min-w-0 flex-col bg-slate-50/90 dark:bg-slate-950/40 @3xl:flex', selectedThread ? 'flex' : 'hidden')}>
              {!selectedThread ? <div className="m-auto flex flex-col items-center gap-2.5 p-6 text-center">
                <div className="mb-1 rounded-2xl border border-sky-200/80 bg-sky-50/90 p-4 text-sky-600 shadow-xs dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-400"><MessagesSquare className="size-8" strokeWidth={1.5} aria-hidden="true" /></div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">选择一段邮件会话</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">在这里阅读往来邮件、下载附件或回复客户。</p>
              </div> : <>
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 bg-white/95 px-3 py-3 dark:border-border dark:bg-card @lg:px-4">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Button type="button" size={historyThread ? 'sm' : 'icon-sm'} variant="ghost" onClick={back}
                      className={cn('text-slate-600 hover:bg-sky-50 hover:text-sky-700', historyThread ? undefined : '@3xl:hidden')}
                      title={historyThread ? '返回发送记录' : '返回会话列表'} aria-label={historyThread ? '返回发送记录' : '返回会话列表'}>
                      <ArrowLeft aria-hidden="true" />{historyThread && <span className="hidden @sm:inline">发送记录</span>}
                    </Button>
                    <div className="min-w-0"><h2 ref={readerHeading} tabIndex={-1} title={subject} className="line-clamp-2 break-words text-base font-semibold leading-snug text-slate-900 outline-none [overflow-wrap:anywhere] dark:text-slate-50">{subject || '邮件会话'}</h2>
                      {detail.data && <p className="mt-1 inline-flex items-center rounded-full border border-sky-200/70 bg-sky-50/80 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300">{detail.data.total} 封邮件</p>}</div>
                  </div>
                  {detail.data?.hasInbound && <Button type="button" size="sm" variant="ghost"
                    className="text-slate-600 hover:bg-sky-50 hover:text-sky-700 dark:text-slate-300 dark:hover:bg-sky-950/50"
                    aria-label={detail.data.unread ? '标为已读' : '标为未读'} title={detail.data.unread ? '标为已读' : '标为未读'}
                    disabled={marking.has(selectedThread) || detail.loading} onClick={() => {
                      readOnOpen.current = null
                      if (detail.data) void markThread(selectedThread, detail.data.unread)
                    }}>
                    {detail.data.unread ? <MailOpen aria-hidden="true" /> : <Mail aria-hidden="true" />}
                    <span className="hidden @3xl:inline">{detail.data.unread ? '标为已读' : '标为未读'}</span>
                  </Button>}
                  {quickReplyParent && <Button type="button" size="sm" variant="outline"
                    className="border-sky-200 bg-sky-50/80 text-sky-700 hover:border-sky-300 hover:bg-sky-100/80 hover:text-sky-800 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                    aria-label={resumeParent ? '继续回复' : '回复'} title={resumeParent ? '继续回复' : '回复'} onClick={() => selectReply(quickReplyParent)}>
                    <Reply aria-hidden="true" /><span className="hidden @sm:inline">{resumeParent ? '继续回复' : '回复'}</span>
                  </Button>}
                </header>
                <div ref={readerBody} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 @3xl:p-4" aria-busy={detail.loading}>
                  {readError?.threadKey === selectedThread && <p role="alert" className="rounded-md border px-3 py-2 text-sm text-destructive">未能更新已读状态。{readError.message}</p>}
                  {detail.loading && !detail.data && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />正在加载邮件往来…</p>}
                  {detail.error && <div role="alert" className="space-y-2 rounded-md border bg-card p-3"><p className="text-sm text-destructive">{detail.error}</p><Button type="button" variant="outline" size="sm" onClick={() => setDetailRevision((value) => value + 1)}>重新加载会话</Button></div>}
                  {detail.data && <>
                    {detail.data.truncated && <p role="status" className="rounded-md border bg-card p-3 text-sm">此会话共 {detail.data.total} 封，当前显示{targetMessage ? '所选邮件和最近的往来' : '最近 100 封邮件'}。</p>}
                    {detail.data.messages.length > 3 && <Button type="button" variant="ghost" size="sm" aria-expanded={showEarlier} onClick={() => setShowEarlier(!showEarlier)}>
                      <MessagesSquare aria-hidden="true" />{showEarlier ? '收起' : '查看'}较早的 {earlierCount} 封邮件
                    </Button>}
                    {detail.data.messages.map((message, index, messages) => {
                      const latest = index === messages.length - 1
                      const isTarget = message.id === targetMessage
                      if (messages.length > 3 && !latest && !isTarget && !showEarlier) return null
                      return <div key={message.id} ref={isTarget ? targetArticle : undefined}>
                        <MailboxMessage message={message} ownAddresses={detail.data?.ownAddresses} defaultExpanded={targetMessage ? isTarget : latest} selected={isTarget || message.id === replyParent?.id} onReply={selectReply} />
                      </div>
                    })}
                    {replyParent && selectedReply && <MailboxReplyForm key={replyParent.id} ref={connectReplyForm} parent={replyParent} initialMode={selectedReply.mode} ownAddresses={detail.data.ownAddresses}
                      defaultSender={detail.data.defaultSender} smtpConfigured={status?.smtpConfigured || false} cache={draftCache} onSent={refresh} onClose={closeReply} />}
                    {!latestParent && <p className="flex items-start gap-2 p-2 text-xs leading-relaxed text-muted-foreground"><Inbox className="size-4 shrink-0" aria-hidden="true" />此会话暂无可关联回复的来信，可同步包含原始 Message-ID 的历史来信。</p>}
                  </>}
                </div>
              </>}
            </section>
          </div>
        </div>
        {showHistory && <div hidden={!!historyThread}>
          {history.error ? <div role="alert" className="space-y-2 p-4 text-sm">
            <p className="text-destructive">未能加载发送记录。{history.error}</p>
            <Button type="button" size="sm" variant="outline" onClick={refresh}>重试</Button>
            {(historyQuery || historySource !== 'all') && <Button type="button" size="sm" variant="ghost" onClick={() => setHistoryFilters('', 1, 'all')}>清空筛选</Button>}
          </div> : <EmailHistoryTable items={history.data?.items || []} page={history.data?.page || 1}
            pageSize={history.data?.pageSize || 20} total={history.data?.total || 0} loading={history.loading}
            query={historyQuery} source={historySource}
            onSearch={q => setHistoryFilters(q, 1, historySource)}
            onSourceChange={nextSource => setHistoryFilters(historyQuery, 1, nextSource)}
            onPageChange={next => setHistoryFilters(historyQuery, next, historySource)}
            onRefresh={refresh}
            onOpenThread={openHistoryThread} onUseAsTemplate={onUseAsTemplate} />}
        </div>}
      </div>

      <Dialog open={markAllOpen} onOpenChange={(open) => { if (!markingAll) setMarkAllOpen(open) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>全部标为已读</DialogTitle>
            <DialogDescription>
              将当前邮箱中全部 {list.latest?.unreadTotal || 0} 个未读会话标记为已读？此操作仅影响后台邮箱状态，不会修改 QQ 邮箱原件。
            </DialogDescription>
          </DialogHeader>
          {readError?.threadKey === 'all' && <p role="alert" className="text-sm text-destructive">{readError.message}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={markingAll} onClick={() => setMarkAllOpen(false)}>取消</Button>
            <Button type="button" disabled={markingAll} onClick={() => void markAllRead()}>
              {markingAll ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
              {markingAll ? '处理中…' : '确认全部已读'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
