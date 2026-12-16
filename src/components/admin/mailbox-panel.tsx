'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, CheckCheck, Clock3, Globe2, Inbox, Loader2, Mail, MailOpen, MessagesSquare, RefreshCw, Reply, Send } from 'lucide-react'
import type { ZodType } from 'zod'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { adminSentHistoryPageSchema, sentHistorySourceFilterSchema, type AdminSentHistorySourceFilter } from '@/lib/admin-sent-history-types'
import type { AdminEmailHistoryItem } from '@/lib/admin-email-store'
import { EmailHistoryTable } from './email-history-table'
import type { MailboxMessage as Message, MailboxThread } from '@/lib/mailbox/types'
import { formatMailboxDate, mailboxDetailSchema, mailboxErrorMessage, mailboxListSchema, mailboxReadStateSchema, mailboxRequest } from './mailbox-client'
import { syncMailboxBatches } from './mailbox-sync'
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

const headerControlClassName = 'h-11 min-w-11 gap-1.5 border-white/25 bg-transparent text-white shadow-none hover:bg-white/15 hover:text-white focus-visible:ring-blue-200 has-[>svg]:px-2 dark:border-white/25 dark:bg-transparent dark:hover:bg-white/15 @lg:h-9 @lg:has-[>svg]:px-3'

function MailboxEnvelope() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative mb-4 h-32 w-52 select-none">
      <div className="absolute inset-x-7 bottom-2 top-6 -rotate-12 rounded-md border border-blue-200 bg-blue-100 dark:border-slate-600 dark:bg-slate-700" />
      <div className="absolute inset-x-5 bottom-4 top-4 -rotate-3 rounded-md border border-slate-300 bg-white dark:border-slate-500 dark:bg-slate-300" />
      <div className="absolute inset-x-4 bottom-3 top-5 rotate-[7deg] overflow-hidden rounded-md border border-slate-300 bg-[#fffefa] shadow-[0_7px_15px_-7px_#122c4955] dark:border-slate-400 dark:bg-[#e9edf0]">
        <div className="h-1 bg-[repeating-linear-gradient(125deg,#245cca_0_9px,transparent_9px_15px,#c67d60_15px_24px,transparent_24px_30px)]" />
        <div className="absolute right-4 top-3 grid size-9 place-items-center border-[3px] border-dotted border-white bg-[#ccddf4] text-[#31568a] outline outline-1 outline-blue-200">
          <Globe2 className="size-5" strokeWidth={1.4} />
        </div>
        <div className="absolute right-11 top-7 size-7 rounded-full border-[3px] border-double border-[#8398ab]/65" />
        <div className="absolute bottom-5 left-4 space-y-1.5">
          <div className="h-1 w-12 rounded-full bg-[#869aaf]" />
          <div className="h-0.5 w-20 bg-[#c9d2db]" />
          <div className="h-0.5 w-14 bg-[#c9d2db]" />
        </div>
      </div>
    </div>
  )
}

interface MailboxPanelProps {
  defaultSender: string
  view: MailView
  onViewChange: (view: MailView) => void
  visible: boolean
  headerActions: ReactNode
  onUseAsTemplate: (item: AdminEmailHistoryItem) => boolean
}

function useMailboxQuery<T>(url: string | null, schema: ZodType<T>, revision: number, enabled = true) {
  const [lastSuccess, setLastSuccess] = useState<{ url: string; revision: number; data: T }>()
  const [lastFailure, setLastFailure] = useState<{ url: string; revision: number; error: string }>()

  useEffect(() => {
    if (!url || !enabled) return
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
  }, [url, schema, revision, enabled])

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
  const activeSync = useRef<AbortController | null>(null)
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
  const history = useMailboxQuery(showHistory ? `/api/admin/email/history?${historyFilters}` : null, adminSentHistoryPageSchema, revision, visible)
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

  useEffect(() => () => activeSync.current?.abort(), [])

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
    if (activeSync.current || !canSyncTarget) return
    const controller = new AbortController()
    activeSync.current = controller
    setSyncing(true)
    setSyncError('')
    try {
      await syncMailboxBatches(targetSince, controller.signal, ({ notice, hasMore }) => {
        setSyncNotice(notice)
        if (hasMore !== undefined) {
          setHasMore(hasMore)
          refresh()
        }
      })
    } catch (error) {
      if (controller.signal.aborted) return
      setSyncNotice('')
      setSyncError(mailboxErrorMessage(error))
      // A disconnected request can still have committed new mail.
      refresh()
    } finally {
      activeSync.current = null
      if (!controller.signal.aborted) setSyncing(false)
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
    <div className="@container mx-auto w-full min-w-0 max-w-[100rem] space-y-3">
      <header className="relative isolate flex flex-wrap items-center justify-between gap-x-5 gap-y-3 overflow-hidden rounded-xl bg-[#122c49] px-3 py-4 text-white @min-[16rem]:px-4 @2xl:px-6 @2xl:py-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-[12%] -z-10 hidden w-52 -skew-x-[32deg] border-x border-white/10 bg-white/[0.025] @2xl:block" />
        <div className="flex min-w-0 items-center gap-3.5">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg border border-white/25 bg-white/[0.08] text-blue-100 @lg:size-12">
            <MailOpen className="size-6" strokeWidth={1.65} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold leading-tight tracking-tight @lg:text-[1.75rem]">企业邮箱</h1>
            <p className="mt-0.5 break-all text-[13px] text-blue-100/90">{status?.defaultSender || defaultSender}</p>
          </div>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 @md:gap-2">
          <MailboxConnectionDialog
            triggerClassName={headerControlClassName}
            status={status}
            since={since}
            syncing={syncing}
            onDateChange={(value) => { setChosenSince(value); setHasMore(false); setSyncNotice(''); setSyncError('') }}
            onSyncWithDate={(value) => { void sync(value) }}
          />
          <Button type="button" variant="outline" disabled={syncing || !canSync} onClick={() => void sync()} aria-label={syncing ? '正在同步' : hasMore ? '继续同步下一批' : '同步邮件'} title={hasMore ? '继续同步下一批' : '同步邮件'}
            className={headerControlClassName}>
            <RefreshCw className={cn('text-blue-200', syncing && 'motion-safe:animate-spin')} aria-hidden="true" /><span className="hidden @min-[16rem]:inline">{syncing ? '同步中…' : hasMore ? '继续同步' : <>同步<span className="hidden @sm:inline">邮件</span></>}</span>
          </Button>
          {headerActions}
        </div>
      </header>
      {status && (!status.configured || !status.smtpConfigured) && <p role="status" className="rounded-lg border border-amber-200/90 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{!status.configured ? 'QQ 收信同步尚未配置。' : ''}{!status.smtpConfigured ? '发信服务尚未配置。' : ''}请打开「邮箱连接」查看详情。</p>}
      {syncNotice && <p role="status" className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-sm text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">{syncNotice}</p>}
      {syncError && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive">{syncError}</p>}

      <div className="min-w-0 overflow-clip rounded-xl border border-slate-200 bg-card shadow-[0_3px_14px_-9px_#203e65] dark:border-slate-700">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-1 border-b border-slate-200 bg-white px-1 dark:border-slate-700 dark:bg-card @lg:px-3">
          <div className="flex flex-wrap items-stretch gap-0.5 @lg:gap-2" role="group" aria-label="邮件管理视图">
            {views.map(({ id, name, icon: Icon }) => <Button key={id} type="button" size="sm" aria-pressed={id === view}
              variant="ghost"
              className={cn(
                'relative h-12 gap-1 rounded-none px-0.5 text-xs shadow-none has-[>svg]:px-0.5 focus-visible:-outline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-500 @min-[16rem]:gap-1.5 @min-[16rem]:text-[13px] @min-[16rem]:has-[>svg]:px-2 @lg:has-[>svg]:px-3',
                id === view
                  ? 'font-semibold text-[#245cca] after:absolute after:inset-x-0.5 after:bottom-0 after:h-[3px] after:rounded-t after:bg-current hover:bg-blue-50/70 hover:text-blue-800 dark:text-blue-300 dark:hover:bg-slate-800 @min-[16rem]:after:inset-x-2'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#122c49] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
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
              <Icon className="hidden size-4 @sm:block" aria-hidden="true" />{name}
              {id === 'unread' && !!list.latest?.unreadTotal && <span className="min-w-4 rounded-full bg-blue-100 px-1 text-[11px] font-semibold tabular-nums text-blue-800 dark:bg-blue-900 dark:text-blue-100">{list.latest.unreadTotal}</span>}
            </Button>)}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!showHistory && !!list.latest?.unreadTotal && (
              <Button type="button" size="sm" variant="ghost" aria-label="全部标为已读" title="全部标为已读" disabled={markingAll} onClick={() => setMarkAllOpen(true)}
                className="h-11 text-slate-600 hover:bg-blue-50 hover:text-[#245cca] dark:text-slate-300 dark:hover:bg-slate-800">
                <CheckCheck className="size-3.5" aria-hidden="true" />
                <span className="hidden @md:inline">全部标为已读</span>
              </Button>
            )}
            {!showHistory && status?.lastSyncedAt && <span className="hidden shrink-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 @3xl:inline-flex">
              <Clock3 className="size-3.5" aria-hidden="true" />最近同步 {formatMailboxDate(status.lastSyncedAt)}（北京时间）
            </span>}
          </div>
        </div>
        <div hidden={showHistory && !historyThread}>
          <div className={cn('grid h-[clamp(20rem,calc(100dvh-18.5rem),64rem)] min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] @3xl:h-[clamp(24rem,calc(100dvh-16.5rem),64rem)]', !historyThread && '@3xl:grid-cols-[minmax(17rem,33%)_minmax(0,1fr)]')}>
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

            <section aria-label="当前邮件会话" className={cn('min-h-0 min-w-0 flex-col bg-[#f4f7fa] dark:bg-[#121d2b] @3xl:flex', selectedThread ? 'flex' : 'hidden')}>
              {!selectedThread ? <div className="m-auto flex flex-col items-center p-6 text-center">
                <MailboxEnvelope />
                <h2 className="text-lg font-semibold tracking-tight text-[#122c49] dark:text-slate-100">选择一段邮件会话</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">在这里阅读往来邮件、下载附件或回复客户。</p>
              </div> : <>
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-3.5 dark:border-slate-700 dark:bg-card @lg:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Button type="button" size={historyThread ? 'sm' : 'icon-sm'} variant="ghost" onClick={back}
                      className={cn('text-slate-600 hover:bg-blue-50 hover:text-blue-700', historyThread ? undefined : '@3xl:hidden')}
                      title={historyThread ? '返回发送记录' : '返回会话列表'} aria-label={historyThread ? '返回发送记录' : '返回会话列表'}>
                      <ArrowLeft aria-hidden="true" />{historyThread && <span className="hidden @sm:inline">发送记录</span>}
                    </Button>
                    <div className="min-w-0"><h2 ref={readerHeading} tabIndex={-1} title={subject} className="line-clamp-2 break-words text-base font-semibold leading-snug text-[#122c49] outline-none [overflow-wrap:anywhere] dark:text-slate-50 @3xl:text-lg">{subject || '邮件会话'}</h2>
                      {detail.data && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400"><MessagesSquare className="size-3.5" aria-hidden="true" />{detail.data.total} 封邮件</p>}</div>
                  </div>
                  {detail.data?.hasInbound && <Button type="button" size="sm" variant="ghost"
                    className="text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950/50"
                    aria-label={detail.data.unread ? '标为已读' : '标为未读'} title={detail.data.unread ? '标为已读' : '标为未读'}
                    disabled={marking.has(selectedThread) || detail.loading} onClick={() => {
                      readOnOpen.current = null
                      if (detail.data) void markThread(selectedThread, detail.data.unread)
                    }}>
                    {detail.data.unread ? <MailOpen aria-hidden="true" /> : <Mail aria-hidden="true" />}
                    <span className="hidden @3xl:inline">{detail.data.unread ? '标为已读' : '标为未读'}</span>
                  </Button>}
                  {quickReplyParent && <Button type="button" size="sm" variant="outline"
                    className="h-10 border-blue-200 bg-blue-50 text-[#245cca] hover:border-blue-300 hover:bg-blue-100 hover:text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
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
