'use client'

import { useCallback, useEffect, useState, useTransition, type ReactNode, type ChangeEvent } from 'react'
import { nonDefaultLocales, type NonDefaultLocale } from '@/i18n/routing'
import { getLocaleTranslation, saveLocaleTranslation, generateLocaleTranslation } from '@/actions/admin/french-translations'
import type { FrenchEditor } from '@/lib/i18n/french-editor'
import type { PublicationKind } from '@/lib/french-publication'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

const localeMeta: Record<NonDefaultLocale, { code: string; name: string }> = {
  fr: { code: 'FR', name: '法语' },
  es: { code: 'ES', name: '西语' },
}

function LocaleTranslationPanel({ kind, id, locale, active }: {
  kind: PublicationKind
  id?: string
  locale: NonDefaultLocale
  active: boolean
}) {
  const { name } = localeMeta[locale]
  const [editor, setEditor] = useState<FrenchEditor | null>(null)
  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const dirty = editor && (status !== (editor.status ?? 'DRAFT') || editor.fields.some(field => values[field.key] !== field.value))

  const loadEditor = useCallback((record: FrenchEditor) => {
    setValues(Object.fromEntries(record.fields.map(field => [field.key, field.value])))
    setStatus(record.status ?? 'DRAFT')
    setEditor(record)
  }, [])

  useEffect(() => {
    if (!active || !id || editor || error || pending) return
    let cancelled = false
    getLocaleTranslation(kind, id, locale).then(result => {
      if (cancelled) return
      if (result.ok) loadEditor(result.editor)
      else setError(result.error)
    }).catch(() => {
      if (!cancelled) setError(`操作失败，请重新加载${name}版本后再试。`)
    })
    return () => { cancelled = true }
  }, [active, id, kind, locale, editor, error, pending, name, loadEditor])

  function submit(action: 'load' | 'save' | 'generate') {
    if (!id || pending) return
    const entityId = id
    setError('')
    setNotice('')
    startTransition(async () => {
      try {
        const result = action === 'load'
          ? await getLocaleTranslation(kind, entityId, locale)
          : action === 'generate'
          ? await generateLocaleTranslation(kind, entityId, locale)
          : await saveLocaleTranslation(kind, entityId, { fields: values, status, expectedUpdatedAt: editor?.updatedAt ?? null }, locale)
        if (!result.ok) { setError(result.error); return }
        const record = result.editor
        loadEditor(record)
        if (action === 'save') setNotice(`${name}版本已保存。`)
        if (action === 'generate') setNotice(record.status === 'PUBLISHED' ? `已保留已发布的${name}版本。` : `${name}草稿已就绪。`)
      } catch {
        setError(`操作失败，请重新加载${name}版本后再试。`)
      }
    })
  }

  return (
    <Card>
      <CardHeader><CardTitle>{name}版本</CardTitle></CardHeader>
      <CardContent className="space-y-5" aria-busy={pending || (active && !!id && !editor && !error)}>
        {!id && <p className="text-sm text-muted-foreground">请先保存英文内容，再打开编辑页添加{name}版本。</p>}
        {id && !editor && !error && <p className="text-sm text-muted-foreground">正在读取{name}版本…</p>}
        {error && <div role="alert" className="space-y-2 text-sm text-destructive">
          <p>{error}</p>
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => submit('load')}>重新加载{name}版本</Button>
        </div>}
        {notice && <p role="status" className="text-sm">{notice}</p>}
        {editor?.excluded && <p className="text-sm text-muted-foreground">该内容已列入{name}永久跳过清单。</p>}
        {editor && !editor.excluded && <form className="space-y-6" onSubmit={event => { event.preventDefault(); submit('save') }}>
          <div className="flex flex-wrap items-center gap-3">
            <Switch id={`${locale}-publication-status`} disabled={pending} checked={status === 'PUBLISHED'}
              onCheckedChange={value => setStatus(value ? 'PUBLISHED' : 'DRAFT')} />
            <Label htmlFor={`${locale}-publication-status`}>{name}发布状态 · {status === 'PUBLISHED' ? '已发布（PUBLISHED）' : '草稿（DRAFT）'}</Label>
            <Button type="button" variant="outline" title={dirty ? "请先保存当前编辑" : undefined} disabled={pending || !!dirty} onClick={() => submit('generate')}>AI 生成{name}草稿</Button>
          </div>
          {editor.fields.map(field => {
            const props = {
              id: `${locale}-field-` + field.key, lang: locale, value: values[field.key] ?? '', disabled: pending,
              required: field.required, onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                setValues(current => ({ ...current, [field.key]: event.target.value }))
                setNotice('')
              },
            }
            return <div key={field.key} className="min-w-0 space-y-2">
              <Label htmlFor={props.id}>{field.label}{field.required ? ' *' : ''}</Label>
              {field.type === 'text' ? <Input {...props} /> :
                <Textarea {...props} rows={field.type === 'json' ? 8 : 3} className={field.type === 'json' ? 'font-mono text-sm' : undefined} />}
              {field.source && <details className="text-xs text-muted-foreground">
                <summary className="w-fit cursor-pointer">查看英文原文</summary>
                <pre lang="en" className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3">{field.source}</pre>
              </details>}
            </div>
          })}
          <Button type="submit" disabled={pending || !dirty}>保存{name}版本</Button>
        </form>}
      </CardContent>
    </Card>
  )
}

export function FrenchTranslationTabs({ kind, id, children }: {
  kind: PublicationKind
  id?: string
  children: ReactNode
}) {
  const [activeTab, setActiveTab] = useState<string>('en')

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList aria-label="内容语言">
        <TabsTrigger value="en" lang="en">EN</TabsTrigger>
        {nonDefaultLocales.map(locale => (
          <TabsTrigger key={locale} value={locale} lang={locale}>{localeMeta[locale].code}</TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="en" forceMount className="data-[state=inactive]:hidden">{children}</TabsContent>
      {nonDefaultLocales.map(locale => (
        <TabsContent key={`${kind}:${id}:${locale}`} value={locale} forceMount className="data-[state=inactive]:hidden">
          <LocaleTranslationPanel kind={kind} id={id} locale={locale} active={activeTab === locale} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
