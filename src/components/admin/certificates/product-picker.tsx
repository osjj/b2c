'use client'

import { useEffect, useState } from 'react'
import { Check, Plus, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { searchProducts } from '@/lib/certificates/client'
import { MAX_PRODUCTS, MAX_QUERY, type ProductOption, type ProductTarget } from '@/lib/certificates/types'

const kinds = { product: '商城商品', common: '常用产品' }

function matches(a: ProductTarget, b: ProductTarget) {
  return a.kind === b.kind && a.id === b.id
}

interface PickerProps {
  selected: ProductOption[]
  onChange: (products: ProductOption[]) => void
  commonEnabled: boolean
  initialTarget?: ProductOption
}

function ProductLabel({ product }: { product: ProductOption }) {
  return <span className="min-w-0 flex-1 text-left [overflow-wrap:anywhere]">
    <span className="block text-sm font-medium">{product.name}</span>
    <span className="text-xs text-slate-500">{kinds[product.kind]}{product.code && ` · ${product.code}`}</span>
  </span>
}

function SearchResults({ selected, commonEnabled, initialTarget, onChange }: PickerProps) {
  const [query, setQuery] = useState({ kind: initialTarget?.kind ?? 'product', q: '', page: 1 })
  const [response, setResponse] = useState<{
    query: typeof query
    result?: Awaited<ReturnType<typeof searchProducts>>
    error?: string
  }>()
  const current = response?.query === query ? response : undefined

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const result = await searchProducts(query)
        if (!cancelled) setResponse({ query, result })
      } catch (reason) {
        if (!cancelled) setResponse({ query, error: reason instanceof Error ? reason.message : '产品加载失败，请重试。' })
      }
    }, query.q ? 250 : 0)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [query])

  const pages = current?.result?.pages ?? 0
  return <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
    <div className="flex flex-wrap items-center gap-2">
      {commonEnabled && <div role="group" aria-label="产品类型" className="flex gap-1">
        {(['product', 'common'] as const).map(kind => <Button
          key={kind} type="button" variant={query.kind === kind ? 'default' : 'outline'}
          aria-pressed={query.kind === kind} className="min-h-11 px-3"
          onClick={() => setQuery({ ...query, kind, page: 1 })}
        >{kinds[kind]}</Button>)}
      </div>}
      <label className="relative min-w-0 flex-1 basis-52">
        <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-slate-500" />
        <Input autoFocus className="h-11 bg-white pl-9" type="search" maxLength={MAX_QUERY}
          aria-label={`搜索${kinds[query.kind]}`} placeholder="搜索名称、SKU 或编号" value={query.q}
          onChange={e => setQuery({ ...query, q: e.target.value, page: 1 })} />
      </label>
    </div>
    {!current && <p role="status" className="py-2 text-sm text-slate-600">正在查找产品…</p>}
    {current?.error && <p role="alert" className="text-sm text-red-700">{current.error}
      <Button type="button" className="min-h-11" variant="link" onClick={() => setQuery({ ...query })}>重试</Button>
    </p>}
    {current?.result && (current.result.items.length ? <div key={`${query.kind}:${query.q}:${query.page}`}
      className="max-h-60 divide-y overflow-y-auto rounded-md border bg-white">
      {current.result.items.map(item => {
        const checked = selected.some(p => matches(item, p))
        const pinned = initialTarget && matches(item, initialTarget)
        return <button key={item.id} type="button" aria-pressed={checked}
          disabled={pinned || (!checked && selected.length >= MAX_PRODUCTS)}
          className="flex min-h-11 w-full items-center gap-3 px-3 py-2 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-60 aria-pressed:bg-teal-50"
          onClick={() => onChange(checked ? selected.filter(p => !matches(item, p)) : [...selected, item])}>
          <ProductLabel product={item} />
          {checked ? <Check aria-hidden="true" className="size-4 shrink-0 text-teal-700" /> : <Plus aria-hidden="true" className="size-4 shrink-0" />}
        </button>
      })}
    </div> : <p role="status" className="py-2 text-sm text-slate-600">没有找到匹配的产品。</p>)}
    {pages > 1 && <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
      <Button type="button" variant="outline" className="min-h-11 px-3" disabled={query.page <= 1}
        onClick={() => setQuery({ ...query, page: query.page - 1 })}>上一页</Button>
      {query.page} / {pages}
      <Button type="button" variant="outline" className="min-h-11 px-3" disabled={query.page >= pages}
        onClick={() => setQuery({ ...query, page: query.page + 1 })}>下一页</Button>
    </div>}
  </div>
}

export function ProductPicker(props: PickerProps) {
  const { selected, onChange, initialTarget } = props
  const [open, setOpen] = useState(false)
  return <section className="space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">关联产品（{selected.length}）</h3>
      <Button type="button" className="min-h-11" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Search aria-hidden="true" />{open ? '收起搜索' : '选择产品'}
      </Button>
    </div>
    <p className="text-xs leading-relaxed text-slate-500">请核对证书上的适用型号后逐项选择。{selected.length >= MAX_PRODUCTS && `最多关联 ${MAX_PRODUCTS} 个产品。`}</p>
    {selected.length > 0 && <ul className="grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">
      {selected.map(item => <li key={`${item.kind}:${item.id}`} className="flex items-center gap-2 rounded-lg border bg-white py-1 pr-1 pl-3">
        <ProductLabel product={item} />
        {initialTarget && matches(initialTarget, item)
          ? <span className="pr-2 text-xs font-medium text-teal-700">当前产品</span>
          : <Button type="button" size="icon" variant="ghost" className="size-11" aria-label={`移除关联 · ${item.name}`}
              onClick={() => onChange(selected.filter(p => !matches(item, p)))}><X aria-hidden="true" /></Button>}
      </li>)}
    </ul>}
    {open && <SearchResults {...props} />}
  </section>
}
