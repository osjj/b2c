'use client'

import { useState, useTransition } from 'react'
import { saveQuotationSettings } from '@/actions/admin/quotation-settings'
import { defaultSealWatermark, sealWatermarkSchema, type WorkbenchSettings } from '@/lib/quotation/workbench-config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { SimpleImagePicker } from './simple-image-picker'
import { SealWatermarkSettings } from './seal-watermark-settings'

export function QuotationSettingsForm({ initialValue }: { initialValue: WorkbenchSettings }) {
  const [value, setForm] = useState(initialValue)
  const [busy, startTransition] = useTransition()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const watermark = sealWatermarkSchema.safeParse(value.sealWatermark)
  const watermarkError = value.useSeal && value.sealWatermark.enabled && !watermark.success
    ? watermark.error.issues[0]?.message : undefined

  function setValue(next: WorkbenchSettings) {
    setMessage('')
    setError('')
    setForm(next)
  }

  function save() {
    if (busy || uploading || watermarkError) return
    // An unfinished text edit must not prevent disabling the watermark or removing the seal.
    const sealWatermark = watermark.success ? watermark.data : { ...value.sealWatermark, text: defaultSealWatermark.text }
    const settings = { ...value, sealWatermark }
    startTransition(async () => {
      setError('')
      setMessage('')
      try {
        const result = await saveQuotationSettings(settings)
        if (!result.success) { setError(result.reason); return }
        setForm(settings)
        setMessage(result.reason)
      } catch { setError('设置保存失败，请重试') }
    })
  }

  return <form className="max-w-4xl space-y-6" onSubmit={(event) => { event.preventDefault(); save() }}>
    <fieldset disabled={busy || uploading} className="space-y-6"><section className="space-y-5 rounded-2xl border bg-white p-6"><h2 className="font-semibold">公司抬头</h2>{([['companyName', '公司名称'], ['contactLine', '联系方式（右侧）'], ['address', '地址（左侧）'], ['website', '网站（右侧）'], ['email', '邮箱（右侧）'], ['tagline', '页脚标语']] as const).map(([key, label]) => <label key={key} className="block space-y-2 text-sm">{label}<Input value={value.brand[key] ?? ''} type={key === 'email' ? 'email' : 'text'} onChange={(e) => setValue({ ...value, brand: { ...value.brand, [key]: e.target.value } })} /></label>)}<p className="text-xs text-slate-500">地址左对齐；联系方式、网站、邮箱右对齐。原来合并填写的内容可手动拆到对应字段。</p></section>
    <section className="grid gap-6 rounded-2xl border bg-white p-4 sm:p-6 md:grid-cols-2">
      {([['logoSourceId', '公司 Logo'], ['sealSourceId', '公司印章']] as const).map(([key, label]) => (
        <div key={key} className="min-w-0 space-y-3">
          <h2 className="font-semibold">{label}</h2>
          <p className="text-xs text-slate-500">可选，不超过 1 MB，建议使用透明背景 PNG。只保留一张。</p>
          <SimpleImagePicker maxImages={1} maxSizeMb={1} label={`上传${label}`}
            images={value[key] ? [{ id: value[key], kind: 'source', name: label }] : []}
            onChange={(images) => {
              const id = images.at(-1)?.id ?? null
              setValue({ ...value, [key]: id, ...(key === 'sealSourceId' ? { useSeal: Boolean(id) } : {}) })
            }}
            onBusy={setUploading} disabled={busy} />
        </div>
      ))}
      <div className="space-y-3 border-t pt-3 md:col-span-2">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={value.useSeal} disabled={!value.sealSourceId} className="size-4 shrink-0 accent-teal-700"
            onChange={event => setValue({ ...value, useSeal: event.target.checked })} />
          正式 PDF 和 Excel 使用印章，并显示报价日期
        </label>
        {value.sealSourceId && (value.useSeal
          ? <SealWatermarkSettings key={value.sealSourceId} sourceId={value.sealSourceId} value={value.sealWatermark}
              error={watermarkError} onChange={sealWatermark => setValue({ ...value, sealWatermark })} />
          : <p className="text-sm text-amber-800">已上传印章但未启用，正式文件不会盖章。需要盖章请勾选上方选项。</p>)}
        <p className="text-xs leading-5 text-slate-600">
          {!value.sealSourceId && '上传印章后会自动勾选盖章，可设置水印并预览。'}
          保存设置后，新生成的正式文件会使用当前的 Logo 和印章设置。预览 PDF 不盖章。已生成的文件不会被覆盖，如需更改请创建修订版再生成。
        </p>
      </div>
    </section>
    <section className="space-y-5 rounded-2xl border bg-white p-6"><h2 className="font-semibold">新报价默认值</h2><label className="block space-y-2 text-sm">默认币种<Input className="max-w-48" maxLength={3} value={value.currency} onChange={(e) => setValue({ ...value, currency: e.target.value.toUpperCase() })} /></label><label className="block space-y-2 text-sm">默认报价条款<Textarea rows={7} value={value.defaultTerms} onChange={(e) => setValue({ ...value, defaultTerms: e.target.value })} /></label></section>
    <section className="rounded-2xl border bg-slate-50 p-6 text-sm text-slate-600"><h2 className="mb-2 font-semibold text-slate-900">内置 Jordan 报价模板</h2><p>A4 横版 · 首屏公司信息 · 后续页简洁页眉 · 产品大图与加粗规格标签 · 末页汇总，空间不足自动续页。</p><p className="mt-2">正式生成通过现有 OPENAI_API_ENDPOINT 和 OPENAI_API_KEY 调用 AI 辅助排版，默认排版模型为 gpt-5.6-sol。仅发送产品名称、规格文字和图片数量，不发送客户信息、价格、图片文件或印章。模板预览不调用 AI。原报价 PDF 的旧客户数据和印章不会被套用。</p><p className="mt-2">公司信息及品牌图片继续使用上方设置。中文仍需要服务器安装可用的中文 TTF。AI、R2 密钥与字体路径只在服务器环境配置中管理。</p></section></fieldset>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm text-teal-700">{message}</p>}
    <Button disabled={busy || uploading || Boolean(watermarkError)} type="submit">{busy ? '保存中…' : '保存报价设置'}</Button>
  </form>
}
