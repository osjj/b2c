'use client'

import { createContext, useContext, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import type { TranslationStatus } from '@prisma/client'
import type { NonDefaultLocale } from '@/i18n/routing'
import type { PublicationKind } from '@/lib/french-publication'
import { frenchStatusLabels, translationLocaleLabels, type FrenchListFilter } from '@/lib/admin/french-list-filter'
import { setLocaleTranslationStatus } from '@/actions/admin/french-translations'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export function FrenchStatusFilter({ value, locale = 'fr' }: { value: FrenchListFilter; locale?: NonDefaultLocale }) {
  return <div key={`${locale}:${value}`} className="flex flex-wrap items-center gap-2 text-sm">
    <label className="flex items-center gap-2">
      译文语言
      <select name="lang" defaultValue={locale} className="h-10 rounded-md border border-input bg-background px-3">
        <option value="fr">FR 法语</option>
        <option value="es">ES 西语</option>
      </select>
    </label>
    <label className="flex items-center gap-2">
      译文状态
      <select name="frStatus" defaultValue={value} className="h-10 rounded-md border border-input bg-background px-3">
        {Object.entries(frenchStatusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
      </select>
    </label>
  </div>
}

type Selection = {
  locale: NonDefaultLocale
  selected: Set<string>
  pending: boolean
  toggle: (id: string, checked: boolean) => void
}
const BatchContext = createContext<Selection | null>(null)

type ListActionsProps = {
  kind: PublicationKind
  eligible: string[]
  locale?: NonDefaultLocale
  children: ReactNode
}

export function FrenchListActions(props: ListActionsProps) {
  // An English record may have both translations. Never carry checked rows across languages.
  return <LocaleListActions key={`${props.kind}:${props.locale ?? 'fr'}`} {...props} />
}

function LocaleListActions({ kind, eligible, locale = 'fr', children }: ListActionsProps) {
  const router = useRouter()
  const [selected, setSelected] = useState(new Set<string>())
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const label = translationLocaleLabels[locale]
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
        const result = await setLocaleTranslationStatus(kind, ids, status, locale)
        if (!result.ok) { setError(result.error); return }
        setSelected(new Set())
        setMessage(`已更新 ${result.updated} 条${label}记录。`)
        router.refresh()
      } catch {
        setError('批量更新失败，请刷新列表后再试。')
      }
    })
  }
  return <BatchContext.Provider value={{ locale, selected, toggle, pending }}>
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={!!eligible.length && ids.length === eligible.length}
            disabled={pending || !eligible.length} onChange={event => setSelected(new Set(event.target.checked ? eligible : []))} />
          选择本页{label}译文（{ids.length}）
        </label>
        <Button type="button" size="sm" variant="outline" disabled={pending || !ids.length} onClick={() => change('PUBLISHED')}>批量发布{label}</Button>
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
  const label = translationLocaleLabels[selection?.locale ?? 'fr']
  return <label className="inline-flex items-center gap-2 whitespace-nowrap">
    <input type="checkbox" aria-label={`选择 ${title} 的${label}译文`} disabled={!status || selection?.pending}
      checked={selection?.selected.has(id) ?? false} onChange={event => selection?.toggle(id, event.target.checked)} />
    <Badge variant={status === 'PUBLISHED' ? 'default' : 'outline'}>{frenchStatusLabels[status ?? 'untranslated']}</Badge>
  </label>
}
