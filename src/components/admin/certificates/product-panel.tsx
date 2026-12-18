'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Link2, LockKeyhole, Search, Unlink, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { linkCertificate, listCertificates } from '@/lib/certificates/client'
import { MAX_QUERY, type Certificate, type ProductOption, type ProductTarget } from '@/lib/certificates/types'
import { useQuotationConfirm } from '../quotation/use-quotation-confirm'
import { CertificateEditor } from './editor'
import { CertificateFiles, ExpiryBadge } from './file-list'

type CertificatePage = Awaited<ReturnType<typeof listCertificates>>

function useCertificates(page: number, target?: ProductTarget, query = '') {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; data?: CertificatePage; error?: string }>()
  const kind = target?.kind
  const id = target?.id
  const key = JSON.stringify([kind, id, query, page, attempt])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const data = await listCertificates({ page, q: query, target: kind && id ? { kind, id } : undefined })
        if (!cancelled) setResult({ key, data })
      } catch (error) {
        if (!cancelled) setResult({ key, error: error instanceof Error ? error.message : '证书加载失败。' })
      }
    }, query ? 250 : 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [kind, id, key, query, page])

  const current = result?.key === key ? result : undefined
  return { data: current?.data, error: current?.error, reload: () => setAttempt(n => n + 1) }
}

function LoadState({ error, retry }: { error?: string; retry: () => void }) {
  if (!error) return <p role="status" className="text-sm text-slate-500">正在读取证书…</p>
  return <div className="flex flex-wrap items-center gap-2">
    <p role="alert" className="text-sm text-red-700">{error}</p>
    <Button type="button" variant="outline" className="min-h-11" onClick={retry}>重新加载证书</Button>
  </div>
}

function Pagination({ page, pages, change, busy }: {
  page: number; pages: number; change: (page: number) => void; busy: boolean
}) {
  if (pages <= 1 && page === 1) return null
  return <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
    <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={busy || page <= 1} onClick={() => change(page - 1)}>上一页</Button>
    <span>{page} / {Math.max(1, pages)}</span>
    <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={busy || page >= pages} onClick={() => change(page + 1)}>下一页</Button>
  </div>
}

function CertificateHeading({ certificate }: { certificate: Certificate }) {
  const { name, standard, number, model, expiresAt } = certificate
  return <div className="min-w-0 flex-1 basis-48 space-y-1 [overflow-wrap:anywhere]">
    <div className="flex flex-wrap items-center gap-2">
      <p className="text-sm font-semibold">{name}</p>
      <ExpiryBadge expiresAt={expiresAt} />
    </div>
    {(standard || number || model) && <p className="text-xs leading-5 text-slate-600">
      {[standard, number && `编号 ${number}`, model && `适用型号 ${model}`].filter(Boolean).join(' · ')}
    </p>}
  </div>
}

function ExistingCertificates({ product, onLink, busy, error, clearError }: {
  product: ProductOption; onLink: (certificate: Certificate) => void; busy: boolean; error: string; clearError: () => void
}) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const list = useCertificates(page, undefined, query.trim())
  const search = useRef<HTMLInputElement>(null)
  return <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] max-w-[min(40rem,calc(100%-2rem))] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-0 p-0"
    onOpenAutoFocus={event => { event.preventDefault(); search.current?.focus() }}>
    <div className="min-w-0 space-y-3 border-b p-4">
      <div className="flex items-center justify-between gap-2">
        <DialogTitle>关联已有证书</DialogTitle>
        <DialogClose asChild>
          <Button type="button" variant="ghost" className="size-11" aria-label="关闭" disabled={busy}><X /></Button>
        </DialogClose>
      </div>
      <DialogDescription className="line-clamp-2 [overflow-wrap:anywhere]">请核对证书的适用型号，确认后将立即关联到「{product.name}」。</DialogDescription>
      <div className="relative">
        <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-slate-500" />
        <Input ref={search} type="search" className="h-11 pl-9" value={query} maxLength={MAX_QUERY} disabled={busy}
          aria-label="搜索证书" placeholder="搜索名称、编号、标准或型号"
          onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault() }}
          onChange={event => { setPage(1); setQuery(event.target.value) }} />
      </div>
      {busy && <p role="status" className="text-sm text-teal-800">正在关联…</p>}
      {error && <LoadState error={error} retry={() => { clearError(); list.reload() }} />}
    </div>
    <div className="min-w-0 space-y-3 overflow-y-auto overscroll-contain p-4">
      {!list.data ? <LoadState error={list.error} retry={list.reload} /> : <>
        {!list.data.items.length && <p className="py-5 text-center text-sm text-slate-500">{query.trim() ? '未找到匹配的证书。' : '暂无可关联的证书。'}</p>}
        {list.data.items.map(certificate => {
          const linked = certificate.products.some(item => item.kind === product.kind && item.id === product.id)
          return <div key={certificate.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
            <CertificateHeading certificate={certificate} />
            <Button type="button" variant="outline" className="min-h-11" disabled={busy || linked || !!error}
              aria-label={`${linked ? '已关联' : '关联'} ${certificate.name}`} onClick={() => onLink(certificate)}>
              {linked ? '已关联' : '关联'}
            </Button>
          </div>
        })}
        <Pagination page={page} pages={list.data.pages} change={setPage} busy={busy} />
      </>}
    </div>
  </DialogContent>
}

function LinkedCertificates({ product, readOnly }: { product: ProductOption; readOnly: boolean }) {
  const [page, setPage] = useState(1)
  const list = useCertificates(page, product)
  const [dialog, setDialog] = useState<'link' | 'create' | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const confirmation = useQuotationConfirm()

  function open(next: typeof dialog) {
    if (locked.current) return
    if (dialog === 'link' && error) list.reload()
    setDialog(next)
    setError('')
    setNotice('')
  }

  function saved(message: string) {
    setDialog(null)
    setNotice(message)
    setPage(1)
    list.reload()
  }

  async function changeLink(certificate: Certificate, linked: boolean) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await linkCertificate(certificate.id, certificate.version, { kind: product.kind, id: product.id }, linked)
      saved(linked ? '证书已关联。' : '已解除关联，原件仍保留在证书库。')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '操作结果未确认，请重新加载证书。')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }

  return <>
    {!readOnly && <div className="flex flex-wrap gap-2">
      {confirmation.dialog}
      <Button type="button" variant="outline" className="min-h-11" disabled={busy || !list.data} onClick={() => open('create')}>
        <Upload aria-hidden="true" />上传证书
      </Button>
      {dialog === 'create' && list.data && <CertificateEditor
        initialTarget={product} commonEnabled={list.data.commonEnabled}
        onClose={needsRefresh => { open(null); if (needsRefresh) list.reload() }}
        onSaved={() => saved('证书已上传并关联。')} />}
      <Dialog open={dialog === 'link'} onOpenChange={show => open(show ? 'link' : null)}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="min-h-11" disabled={busy || !list.data}>
            <Link2 aria-hidden="true" />关联已有证书
          </Button>
        </DialogTrigger>
        {dialog === 'link' && <ExistingCertificates product={product} onLink={certificate => changeLink(certificate, true)}
          busy={busy} error={error} clearError={() => { setError(''); list.reload() }} />}
      </Dialog>
    </div>}
    {dialog !== 'link' && busy && <p role="status" className="text-sm text-slate-600">正在解除关联…</p>}
    {notice && <p role="status" className="text-sm text-teal-800">{notice}</p>}
    {dialog !== 'link' && error && <LoadState error={error} retry={() => { setError(''); list.reload() }} />}
    {!list.data ? <LoadState error={list.error} retry={list.reload} /> : <>
      {!list.data.items.length && <p className="text-sm text-slate-500">暂无关联证书。</p>}
      {list.data.items.map(certificate => <div key={certificate.id} className="min-w-0 space-y-2 rounded-lg border bg-white px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <CertificateHeading certificate={certificate} />
          {!readOnly && <Button type="button" size="sm" variant="ghost" className="min-h-11 text-slate-600 hover:text-red-700" disabled={busy}
            aria-label={`解除关联 ${certificate.name}`} onClick={() => confirmation.ask(
              '解除证书关联', `确认解除「${certificate.name}」与当前产品的关联？证书原件和其他产品的关联都会保留。`,
              () => { void changeLink(certificate, false) }, '[overflow-wrap:anywhere]',
            )}>
            <Unlink aria-hidden="true" />解除关联
          </Button>}
        </div>
        <div className="border-t">
          <CertificateFiles files={certificate.files} />
        </div>
      </div>)}
      <Pagination page={page} pages={list.data.pages} change={setPage} busy={busy} />
    </>}
  </>
}

export function ProductCertificates({ product, readOnly = false }: { product?: ProductOption; readOnly?: boolean }) {
  const heading = useId()
  return <section aria-labelledby={heading} className="min-w-0 space-y-3 rounded-xl border bg-slate-50 p-3 sm:p-4" onSubmit={event => event.stopPropagation()}>
    <div className="space-y-1">
      <h3 id={heading} className="flex items-center gap-2 text-sm font-semibold"><LockKeyhole aria-hidden="true" className="size-4 text-teal-800" />认证证书（仅内部）</h3>
      {!readOnly && <p className="text-xs leading-5 text-slate-600">
        {product ? '关联操作立即生效。证书仅管理员可见，不会出现在商城、画册或报价单中。' : '请先保存产品，再上传或关联证书。'}
      </p>}
    </div>
    {product && <LinkedCertificates key={`${product.kind}:${product.id}`} product={product} readOnly={readOnly} />}
  </section>
}
