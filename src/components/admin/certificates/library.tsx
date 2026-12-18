'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Archive, ArchiveRestore, ArrowUpRight, FileBadge, LockKeyhole, Pencil, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { archiveCertificate, listCertificates } from '@/lib/certificates/client'
import { MAX_QUERY, type Certificate, type CertificateFilter } from '@/lib/certificates/types'
import { useQuotationConfirm } from '../quotation/use-quotation-confirm'
import { CertificateEditor } from './editor'
import { CertificateFiles, ExpiryBadge } from './file-list'

const filters = [
  ['active', '全部证书'], ['expiring', '30 天内到期'], ['expired', '已过期'], ['archived', '已归档'],
] as const

function ProductLinks({ products }: { products: Certificate['products'] }) {
  if (!products.length) return <p className="text-sm text-slate-500">尚未关联产品</p>
  const links = <ul className="max-h-52 overflow-y-auto">
    {products.map(product => <li key={`${product.kind}:${product.id}`}>
      <Link prefetch={false} href={`/admin/${product.kind === 'product' ? 'products' : 'quotation-products'}/${product.id}`}
        className="flex min-h-11 items-center gap-2 py-1 text-sm text-teal-800 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2">
        <span className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">{product.kind === 'product' ? '商城' : '常用'}</span>
        <span className="min-w-0 [overflow-wrap:anywhere]">{product.name}{product.code && <span className="ml-1 text-slate-500">· {product.code}</span>}</span>
        <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
      </Link>
    </li>)}
  </ul>
  return products.length <= 2 ? links : <details>
    <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-teal-800">关联产品（{products.length}）</summary>
    {links}
  </details>
}

interface RecordProps {
  certificate: Certificate
  busy: boolean
  onEdit: () => void
  onArchive: () => void
}

function CertificateRecord({ certificate, busy, onEdit, onArchive }: RecordProps) {
  const { name, standard, number, model, notes, archived, expiresAt, products, files } = certificate
  return <article className="min-w-0 rounded-xl border bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-slate-100 px-3 py-2 sm:px-5">
      <div className="flex min-w-0 flex-wrap items-center gap-2 py-1.5">
        <h2 className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{name}</h2>
        <ExpiryBadge expiresAt={expiresAt} />
      </div>
      <div className="flex flex-wrap gap-1">
        {!archived && <Button type="button" className="min-h-11" size="sm" variant="outline" disabled={busy} onClick={onEdit}>
          <Pencil aria-hidden="true" />编辑
        </Button>}
        <Button type="button" className="min-h-11 text-slate-600" size="sm" variant="ghost" disabled={busy} onClick={onArchive}>
          {archived ? <><ArchiveRestore aria-hidden="true" />恢复</> : <><Archive aria-hidden="true" />归档</>}
        </Button>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-4 px-3 py-4 sm:px-5 lg:grid-cols-2 lg:gap-8">
      <div className="min-w-0 space-y-2">
        {(number || standard || model) && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm [overflow-wrap:anywhere]">
          {number && <><dt className="text-slate-500">证书编号</dt><dd>{number}</dd></>}
          {standard && <><dt className="text-slate-500">认证标准</dt><dd>{standard}</dd></>}
          {model && <><dt className="text-slate-500">适用型号</dt><dd>{model}</dd></>}
        </dl>}
        <ProductLinks products={products} />
        {notes && <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-3 text-slate-600">内部备注</summary>
          <p className="max-h-48 overflow-y-auto rounded-md bg-slate-50 p-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{notes}</p>
        </details>}
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-medium text-slate-600">证书附件（{files.length}）</h3>
        <CertificateFiles files={files} />
      </div>
    </div>
  </article>
}

export function CertificateLibrary() {
  const [query, setQuery] = useState<{ q: string; filter: CertificateFilter; page: number }>({ q: '', filter: 'active', page: 1 })
  const [response, setResponse] = useState<{
    query: typeof query
    data?: Awaited<ReturnType<typeof listCertificates>>
    error?: string
  }>()
  const [editor, setEditor] = useState<Certificate | 'new' | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const busy = useRef(false)
  const confirmation = useQuotationConfirm()
  const current = response?.query === query ? response : undefined
  const data = current?.data

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const result = await listCertificates(query)
        if (cancelled) return
        if (query.page > Math.max(result.pages, 1)) setQuery({ ...query, page: Math.max(result.pages, 1) })
        else setResponse({ query, data: result })
      } catch (reason) {
        if (!cancelled) setResponse({ query, error: reason instanceof Error ? reason.message : '加载证书失败，请重试。' })
      }
    }, query.q ? 250 : 0)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [query])

  function changeQuery(changes: Partial<typeof query>) {
    setQuery({ ...query, page: 1, ...changes })
    setMessage('')
    setError('')
  }

  async function archive(certificate: Certificate) {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await archiveCertificate(certificate.id, certificate.version, !certificate.archived)
      setMessage(certificate.archived ? '已恢复证书。' : '已归档证书，可在“已归档”中恢复。')
      setQuery({ ...query })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '无法确认操作结果，请刷新后重试。')
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  function confirmArchive(certificate: Certificate) {
    confirmation.ask(
      certificate.archived ? '恢复证书' : '归档证书',
      certificate.archived
        ? `确认恢复“${certificate.name}”？原关联产品将重新显示此证书。`
        : `确认归档“${certificate.name}”？关联产品将隐藏此证书。附件和关联记录会保留，之后可以恢复。`,
      () => void archive(certificate),
      'max-h-48 min-w-0 overflow-y-auto [overflow-wrap:anywhere]',
    )
  }

  return <div className="mx-auto max-w-6xl space-y-5 text-slate-900">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">证书管理</h1>
        <p className="flex items-start gap-1.5 text-sm leading-5 text-slate-600">
          <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          仅管理员可查看和下载。证书不会显示在商城、报价单或画册中。
        </p>
      </div>
      <Button type="button" className="min-h-11" disabled={!data || saving} onClick={() => setEditor('new')}>
        <Plus aria-hidden="true" />新建证书
      </Button>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="证书筛选" className="grid w-full grid-cols-2 gap-1 sm:flex sm:w-auto sm:flex-wrap">
        {filters.map(([filter, label]) => <Button key={filter} type="button"
          className="min-h-11 px-1 sm:px-3" variant={filter === query.filter ? 'default' : 'ghost'}
          aria-pressed={filter === query.filter} disabled={saving} onClick={() => changeQuery({ filter })}>
          {label}
        </Button>)}
      </div>
      <label className="relative w-full min-w-0 sm:w-80">
        <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-slate-500" />
        <Input type="search" aria-label="搜索证书" placeholder="证书、型号或产品"
          className="h-11 bg-white pl-9" maxLength={MAX_QUERY} disabled={saving}
          value={query.q} onChange={e => changeQuery({ q: e.target.value })} />
      </label>
    </div>

    {confirmation.dialog}
    {editor && data && <CertificateEditor certificate={editor === 'new' ? undefined : editor} commonEnabled={data.commonEnabled}
      onClose={needsRefresh => {
        setEditor(null)
        if (needsRefresh) changeQuery(editor === 'new' ? { q: '', filter: 'active' } : { page: query.page })
      }}
      onSaved={() => {
        setEditor(null)
        if (editor === 'new') changeQuery({ q: '', filter: 'active' })
        else changeQuery({ page: query.page })
        setMessage('证书已保存。')
      }} />}
    {message && <p role="status" className="text-sm text-teal-800">{message}</p>}
    {saving && <p role="status" className="text-sm text-slate-600">正在保存…</p>}
    {(current?.error || error) && <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-sm text-red-700 [overflow-wrap:anywhere]">{current?.error || error}</p>
      <Button type="button" className="min-h-11" variant="outline" onClick={() => changeQuery({ page: query.page })}>刷新列表</Button>
    </div>}
    {!current && <p role="status" className="py-8 text-center text-sm text-slate-600">正在加载证书…</p>}
    {data && (data.items.length ? <>
      <p role="status" className="text-sm text-slate-500">共 {data.total} 份证书</p>
      <div className="space-y-4">
        {data.items.map(certificate => <CertificateRecord key={certificate.id} certificate={certificate}
          busy={saving} onEdit={() => setEditor(certificate)} onArchive={() => confirmArchive(certificate)} />)}
      </div>
      {data.pages > 1 && <nav aria-label="证书分页" className="flex flex-wrap items-center justify-center gap-3 text-sm">
        <Button type="button" className="min-h-11" variant="outline" disabled={query.page <= 1 || saving}
          onClick={() => changeQuery({ page: query.page - 1 })}>上一页</Button>
        {query.page} / {data.pages}
        <Button type="button" className="min-h-11" variant="outline" disabled={query.page >= data.pages || saving}
          onClick={() => changeQuery({ page: query.page + 1 })}>下一页</Button>
      </nav>}
    </> : <div role="status" className="space-y-2 rounded-xl border bg-white px-3 py-12 text-center">
      <FileBadge aria-hidden="true" className="mx-auto mb-3 size-8 text-slate-400" />
      <p className="font-medium">{query.q || query.filter !== 'active' ? '没有符合条件的证书' : '暂无证书'}</p>
      {query.q || query.filter !== 'active'
        ? <Button type="button" className="min-h-11" variant="link" onClick={() => changeQuery({ q: '', filter: 'active' })}>查看全部证书</Button>
        : <p className="text-sm text-slate-500">新建证书后，可将同一份附件关联到多个产品。</p>}
    </div>)}
  </div>
}
