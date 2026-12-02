'use client'

import { useState, useTransition, type ReactNode, type ChangeEvent } from 'react'
import { getFrenchTranslation, saveFrenchTranslation, generateFrenchTranslation } from '@/actions/admin/french-translations'
import type { FrenchEditor } from '@/lib/i18n/french-editor'
import type { PublicationKind } from '@/lib/french-publication'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

export function FrenchTranslationTabs({ kind, id, children }: {
  kind: PublicationKind
  id?: string
  children: ReactNode
}) {
  const [editor, setEditor] = useState<FrenchEditor | null>(null)
  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const dirty = editor && (status !== (editor.status ?? 'DRAFT') || editor.fields.some(field => values[field.key] !== field.value))

  function submit(action: 'load' | 'save' | 'generate') {
    if (!id || pending) return
    const entityId = id
    setError('')
    setNotice('')
    startTransition(async () => {
      try {
        const result = action === 'load'
          ? await getFrenchTranslation(kind, entityId)
          : action === 'generate'
          ? await generateFrenchTranslation(kind, entityId)
          : await saveFrenchTranslation(kind, entityId, { fields: values, status, expectedUpdatedAt: editor?.updatedAt ?? null })
        if (!result.ok) { setError(result.error); return }
        const record = result.editor
        setValues(Object.fromEntries(record.fields.map(field => [field.key, field.value])))
        setStatus(record.status ?? 'DRAFT')
        setEditor(record)
        if (action === 'save') setNotice('法语版本已保存。')
        if (action === 'generate') setNotice(record.status === 'PUBLISHED' ? '已保留已发布的法语版本。' : '法语草稿已就绪。')
      } catch {
        setError('操作失败，请重新加载法语版本后再试。')
      }
    })
  }

  return (
    <Tabs defaultValue="en" onValueChange={lang => { if (lang === 'fr' && !editor && !pending) submit('load') }}>
      <TabsList aria-label="内容语言">
        <TabsTrigger value="en" lang="en">EN</TabsTrigger>
        <TabsTrigger value="fr" lang="fr">FR</TabsTrigger>
      </TabsList>
      <TabsContent value="en" forceMount className="data-[state=inactive]:hidden">{children}</TabsContent>
      <TabsContent value="fr" forceMount className="data-[state=inactive]:hidden">
        <Card>
          <CardHeader><CardTitle>法语版本</CardTitle></CardHeader>
          <CardContent className="space-y-5" aria-busy={pending}>
            {!id && <p className="text-sm text-muted-foreground">请先保存英文内容，再打开编辑页添加法语版本。</p>}
            {id && !editor && !error && <p className="text-sm text-muted-foreground">正在读取法语版本…</p>}
            {error && <div role="alert" className="space-y-2 text-sm text-destructive">
              <p>{error}</p>
              <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => submit('load')}>重新加载法语版本</Button>
            </div>}
            {notice && <p role="status" className="text-sm">{notice}</p>}
            {editor?.excluded && <p className="text-sm text-muted-foreground">该内容已列入法语永久跳过清单。</p>}
            {editor && !editor.excluded && <form className="space-y-6" onSubmit={event => { event.preventDefault(); submit('save') }}>
              <div className="flex flex-wrap items-center gap-3">
                <Switch id="french-publication-status" disabled={pending} checked={status === 'PUBLISHED'}
                  onCheckedChange={value => setStatus(value ? 'PUBLISHED' : 'DRAFT')} />
                <Label htmlFor="french-publication-status">法语发布状态 · {status === 'PUBLISHED' ? '已发布（PUBLISHED）' : '草稿（DRAFT）'}</Label>
                <Button type="button" variant="outline" title={dirty ? "请先保存当前编辑" : undefined} disabled={pending || !!dirty} onClick={() => submit('generate')}>AI 生成法语草稿</Button>
              </div>
              {editor.fields.map(field => {
                const props = {
                  id: 'fr-field-' + field.key, lang: 'fr', value: values[field.key] ?? '', disabled: pending,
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
              <Button type="submit" disabled={pending || !dirty}>保存法语版本</Button>
            </form>}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
