'use client'

import { Cable, Mail, MailCheck, RefreshCw, Server } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { MailboxStatus } from '@/lib/mailbox/types'
import { formatMailboxDate } from './mailbox-client'

interface MailboxConnectionDialogProps {
  triggerClassName: string
  status?: MailboxStatus
  since: string
  syncing: boolean
  onDateChange: (value: string) => void
  onSyncWithDate?: (value: string) => void
}

export function MailboxConnectionDialog({ triggerClassName, status, since, syncing, onDateChange, onSyncWithDate }: MailboxConnectionDialogProps) {
  const [open, setOpen] = useState(false)
  const [draftDate, setDraftDate] = useState(since)
  const today = new Date().toISOString().slice(0, 10)
  const effectiveDate = draftDate || since
  const canSyncDate = Boolean(status?.configured && effectiveDate && effectiveDate <= today && !syncing)

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (nextOpen) setDraftDate(since)
      setOpen(nextOpen)
    }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" aria-label="邮箱连接" title="邮箱连接"
          className={triggerClassName}>
          <Cable className="text-blue-200" aria-hidden="true" /><span className="hidden @min-[16rem]:inline"><span className="hidden @sm:inline">邮箱</span>连接</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>邮箱连接</DialogTitle>
          <DialogDescription>查看收发配置，设置下次同步的起始日期。</DialogDescription>
        </DialogHeader>
        <form className="grid min-w-0 gap-4" onSubmit={(event) => {
          event.preventDefault()
          if (effectiveDate && effectiveDate !== since) onDateChange(effectiveDate)
          setOpen(false)
        }}>
          {status ? <>
            <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-900">
              <div className="py-3"><dt className="flex items-center gap-2 font-medium"><Server className="size-4" aria-hidden="true" />QQ 收信同步</dt>
                <dd className="mt-1 break-all text-muted-foreground">{status.configured ? status.account || '已配置' : '尚未配置'}</dd></div>
              <div className="py-3"><dt className="flex items-center gap-2 font-medium"><Mail className="size-4" aria-hidden="true" />同步的企业邮箱</dt>
                <dd className="mt-1 break-all text-muted-foreground">{status.aliases.join('、') || '尚未设置'}</dd></div>
              <div className="py-3"><dt className="flex items-center gap-2 font-medium"><MailCheck className="size-4" aria-hidden="true" />回复发件人</dt>
                <dd className="mt-1 break-all text-muted-foreground">{status.defaultSender} · {status.smtpConfigured ? '发信服务已配置' : '发信服务尚未配置'}</dd></div>
            </dl>
            {!status.configured && <p className="rounded-md bg-muted p-3 text-sm">请在 QQ 邮箱开启 IMAP，在服务器设置邮箱账号、授权码和关联企业邮箱地址。配置生效后刷新会话列表。</p>}
            <div className="space-y-2">
              <Label htmlFor="mailbox-since">历史邮件开始日期</Label>
              <Input id="mailbox-since" name="since" type="date" value={effectiveDate} onChange={(event) => setDraftDate(event.target.value)} disabled={syncing} required max={today} />
              <p className="text-xs leading-relaxed text-muted-foreground">首次默认最近 90 天。按相同日期继续同步可接续上一批进度，QQ 邮箱的已读状态保持原样。</p>
            </div>
            <p className="text-xs text-muted-foreground">最近同步 · {status.lastSyncedAt ? `${formatMailboxDate(status.lastSyncedAt)}（北京时间）` : '尚无记录'}</p>
          </> : <p className="text-sm text-muted-foreground">暂未获取连接信息，可返回邮箱刷新列表。</p>}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {status?.configured && onSyncWithDate && (
              <Button type="button" variant="outline" disabled={!canSyncDate}
                className="border-blue-200 bg-blue-50/70 text-[#245cca] hover:bg-blue-100 hover:text-blue-800 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300"
                onClick={() => {
                  if (effectiveDate && effectiveDate !== since) onDateChange(effectiveDate)
                  setOpen(false)
                  if (effectiveDate) onSyncWithDate(effectiveDate)
                }}>
                <RefreshCw aria-hidden="true" />保存并同步
              </Button>
            )}
            <Button type="submit" className="bg-[#245cca] text-white hover:bg-blue-800">完成</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
