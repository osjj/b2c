'use client'

import type { FormEventHandler, ReactNode, Ref, RefObject } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { ReplyEditorHandle } from './mailbox-reply-editor'

interface MailboxComposeDialogProps {
  open: boolean
  onClose?: () => void
  closeLabel: string
  closeDisabled?: boolean
  title: string
  titleRef?: Ref<HTMLHeadingElement>
  description?: string
  icon: LucideIcon
  headerAction?: ReactNode
  wide?: boolean
  formId: string
  formRef: Ref<HTMLFormElement>
  editorRef: RefObject<ReplyEditorHandle | null>
  focusOnOpen: () => void
  onSubmit: FormEventHandler<HTMLFormElement>
  children: ReactNode
}

export function MailboxComposeDialog({
  open, onClose, closeLabel, closeDisabled, title, titleRef, description, icon: Icon, headerAction,
  wide, formId, formRef, editorRef, focusOnOpen, onSubmit, children,
}: MailboxComposeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={next => { if (!next && !closeDisabled) onClose?.() }}>
      <DialogContent showCloseButton={false}
        {...(!description && { 'aria-describedby': undefined })}
        className={`flex max-h-[94dvh] flex-col gap-0 overflow-hidden p-0 motion-safe:transition-[max-width] ${wide ? 'max-w-[min(76rem,calc(100%-1rem))]' : 'max-w-[min(60rem,calc(100%-1rem))]'}`}
        onOpenAutoFocus={event => { event.preventDefault(); focusOnOpen() }}
        onCloseAutoFocus={event => event.preventDefault()}
        onEscapeKeyDown={event => { if (editorRef.current?.closeLink()) event.preventDefault() }}>
        <form id={formId} ref={formRef} onSubmit={onSubmit}
          className="flex min-h-0 flex-col [@media(max-height:24rem)]:block [@media(max-height:24rem)]:overflow-y-auto">
          <header className="flex shrink-0 items-start justify-between gap-2 bg-[#122c49] px-4 py-4 text-white sm:px-5">
            <div className="min-w-0">
              <DialogTitle ref={titleRef} tabIndex={-1} className="flex min-h-8 items-center gap-2 text-base font-semibold outline-none">
                <Icon className="size-4 text-blue-200" aria-hidden="true" />{title}
              </DialogTitle>
              {description && <DialogDescription title={description} className="line-clamp-2 text-xs text-blue-100/90 [overflow-wrap:anywhere]">
                {description}
              </DialogDescription>}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {headerAction}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={closeLabel} title={closeLabel}
                className="text-blue-100 hover:bg-white/10 hover:text-white dark:hover:bg-white/10" disabled={closeDisabled} onClick={onClose}>
                <X aria-hidden="true" />
              </Button>
            </div>
          </header>
          {children}
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function MailboxComposeFooter({ children }: { children: ReactNode }) {
  return <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-blue-100 bg-slate-50/70 px-4 py-3 dark:border-border dark:bg-card sm:px-5">{children}</footer>
}
