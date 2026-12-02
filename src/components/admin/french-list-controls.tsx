'use client'

import { createContext, useContext, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import type { TranslationStatus } from '@prisma/client'
import type { PublicationKind } from '@/lib/french-publication'
import { frenchStatusLabels, type FrenchListFilter } from '@/lib/admin/french-list-filter'
import { setFrenchTranslationStatus } from '@/actions/admin/french-translations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export function FrenchStatusFilter({ value }: { value: FrenchListFilter }) {
  return <label className="flex items-center gap-2 text-sm">
    法语状态
    <select name="frStatus" defaultValue={value} className="h-10 rounded-md border border-input bg-background px-3">
      {Object.entries(frenchStatusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
    </select>
  </label>
}

type Selection = {
  selected: Set<string>
  pending: boolean
  toggle: (id: string, checked: boolean) => void
}
const BatchContext = createContext<Selection | null>(null)

export function FrenchListActions({ kind, eligible, children }: {
  kind: PublicationKind
  eligible: string[]
  children: ReactNode
}) {
  const router = useRouter()
  const [selected, setSelected] = useState(new Set<string>())
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const ids = eligible.filter(id => selected.has(id))
  function toggle(id: string, checked: boolean) {
    setSelected(previous => {
      const next = new Set(previous)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }
  function change(status: TranslationStatus) {
    if (!ids.length || pending) return
    setMessage('')
    setError('')
    startTransition(async () => {
      try {
        const result = await setFrenchTranslationStatus(kind, ids, status)
        if (!result.ok) { setError(result.error); return }
        setSelected(new Set())
        setMessage(`已更新 ${result.updated} 条法语记录。`)
        router.refresh()
      } catch {
        setError('批量更新失败，请刷新列表后再试。')
      }
    })
  }
  return <BatchContext.Provider value={{ selected, toggle, pending }}>
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={!!eligible.length && ids.length === eligible.length}
            disabled={pending || !eligible.length} onChange={event => setSelected(new Set(event.target.checked ? eligible : []))} />
          选择本页译文（{ids.length}）
        </label>
        <Button type="button" size="sm" variant="outline" disabled={pending || !ids.length} onClick={() => change('PUBLISHED')}>批量发布法语</Button>
        <Button type="button" size="sm" variant="outline" disabled={pending || !ids.length} onClick={() => change('DRAFT')}>批量转为草稿</Button>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
      {children}
    </div>
  </BatchContext.Provider>
}

export function FrenchRowStatus({ id, title, status }: { id: string; title: string; status: TranslationStatus | null }) {
  const selection = useContext(BatchContext)
  return <label className="inline-flex items-center gap-2 whitespace-nowrap">
    <input type="checkbox" aria-label={`选择 ${title} 的法语译文`} disabled={!status || selection?.pending}
      checked={selection?.selected.has(id) ?? false} onChange={event => selection?.toggle(id, event.target.checked)} />
    <Badge variant={status === 'PUBLISHED' ? 'default' : 'outline'}>{frenchStatusLabels[status ?? 'untranslated']}</Badge>
  </label>
}
