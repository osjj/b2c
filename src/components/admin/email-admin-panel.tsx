'use client'

import { useCallback, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { SquarePen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmailSendForm, type EmailSendFormRef } from './email-send-form'
import { MailboxPanel, type MailView } from './mailbox-panel'
import type { AdminEmailHistoryItem } from '@/lib/admin-email-store'

interface EmailAdminPanelProps {
  defaultSender: string
  smtpConfigured: boolean
}

export function EmailAdminPanel({
  defaultSender, smtpConfigured,
}: EmailAdminPanelProps) {
  const searchParams = useSearchParams()
  const view = searchParams.get('view')
  const composeOpen = view === 'compose'
  // Old pagination links used only ?page=N. They should still open the history.
  const defaultView = searchParams.has('page') ? 'history' : 'mailbox'
  const workspaceView = composeOpen ? searchParams.get('from') : view
  const currentView = workspaceView || defaultView
  const mailView: MailView = currentView === 'history' || currentView === 'unread' ? currentView : 'mailbox'
  const [composerMounted, setComposerMounted] = useState(composeOpen)
  const [hasDraft, setHasDraft] = useState(false)
  const [replaceDraftItem, setReplaceDraftItem] = useState<AdminEmailHistoryItem | null>(null)
  const formRef = useRef<EmailSendFormRef | null>(null)
  const composeButton = useRef<HTMLButtonElement>(null)
  const pendingTemplate = useRef<AdminEmailHistoryItem | null>(null)

  const connectComposer = useCallback((form: EmailSendFormRef | null) => {
    formRef.current = form
    if (form && pendingTemplate.current) {
      const template = pendingTemplate.current
      pendingTemplate.current = null
      form.useTemplate(template)
    }
  }, [])

  function changeView(next: MailView | 'compose') {
    const params = new URLSearchParams(searchParams)
    params.set('view', next)
    if (next === 'compose') params.set('from', mailView)
    else {
      params.delete('from')
      if (next !== 'history') {
        params.delete('thread')
        params.delete('message')
      }
    }
    window.history.replaceState(null, '', `?${params.toString()}`)
  }

  function applyTemplateAndOpen(item: AdminEmailHistoryItem) {
    if (formRef.current) formRef.current.useTemplate(item)
    else pendingTemplate.current = item
    setComposerMounted(true)
    changeView('compose')
    requestAnimationFrame(() => document.getElementById('to')?.focus())
  }

  function openComposer(item?: AdminEmailHistoryItem) {
    if (item) {
      if (formRef.current?.hasDraft()) {
        setReplaceDraftItem(item)
        return true
      }
      applyTemplateAndOpen(item)
      return true
    }
    setComposerMounted(true)
    changeView('compose')
    requestAnimationFrame(() => document.getElementById('to')?.focus())
    return true
  }

  function closeComposer() {
    setComposerMounted(true)
    setHasDraft(Boolean(formRef.current?.hasDraft()))
    changeView(mailView)
    requestAnimationFrame(() => composeButton.current?.focus())
  }

  return (
    <div className="-mx-3 min-w-0 sm:mx-0">
      <div hidden={composeOpen}>
        <MailboxPanel
          defaultSender={defaultSender}
          headerActions={
            <Button ref={composeButton} type="button" onClick={() => openComposer()}
              className="bg-sky-600 text-white shadow-xs hover:bg-sky-700 focus-visible:ring-sky-400 dark:bg-sky-500 dark:hover:bg-sky-400">
              <SquarePen aria-hidden="true" />{hasDraft ? '继续写信' : '写邮件'}
            </Button>
          }
          view={mailView}
          visible={!composeOpen}
          onViewChange={changeView}
          onUseAsTemplate={openComposer}
        />
      </div>
      {(composerMounted || composeOpen) && (
        <div hidden={!composeOpen}>
          <EmailSendForm ref={connectComposer} defaultSender={defaultSender}
            smtpConfigured={smtpConfigured} onClose={closeComposer} />
        </div>
      )}
      <Dialog open={Boolean(replaceDraftItem)} onOpenChange={(open) => { if (!open) setReplaceDraftItem(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>替换当前写信草稿？</DialogTitle>
            <DialogDescription>
              使用此历史邮件作为模板会覆盖「写邮件」中的现有草稿内容，当前草稿中的附件也会一并移除。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReplaceDraftItem(null)}>保留当前草稿</Button>
            <Button type="button" onClick={() => {
              const target = replaceDraftItem
              setReplaceDraftItem(null)
              if (target) applyTemplateAndOpen(target)
            }}>确认替换</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
