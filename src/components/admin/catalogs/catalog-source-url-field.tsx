'use client'

import { useId } from 'react'
import { ExternalLink, LockKeyhole, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { catalogSourceUrlSchema } from '@/lib/catalog-pdf/types'

export function CatalogSourceUrlField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const parsed = catalogSourceUrlSchema.safeParse(value)
  const error = parsed.success ? null : parsed.error.issues[0]?.message

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <Label htmlFor={id} className="text-xs">商品来源</Label>
        <span id={`${id}-hint`} className="inline-flex items-center gap-1 text-muted-foreground">
          <LockKeyhole className="size-3" aria-hidden="true" />
          仅后台可见，不显示在画册预览和 PDF 中
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <Input
          id={id}
          type="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="粘贴第三方商品链接（https://…）"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
        />
        {parsed.success && parsed.data && (
          <Button type="button" variant="outline" size="icon" asChild>
            <a
              href={parsed.data}
              target="_blank"
              rel="noopener noreferrer"
              title="打开商品来源"
              aria-label="打开商品来源"
            >
              <ExternalLink />
            </a>
          </Button>
        )}
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="清空商品来源"
            aria-label="清空商品来源"
            onClick={() => onChange('')}
          >
            <X />
          </Button>
        )}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
