'use client'

import { useRef, useState } from 'react'
import { FileText, LoaderCircle, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { saveCertificate } from '@/lib/certificates/client'
import { CertificateError, MAX_FILE_BYTES, MAX_FILES, MAX_NEW_BYTES, type Certificate, type ProductOption } from '@/lib/certificates/types'
import { ProductPicker } from './product-picker'

const MIB = 1024 * 1024
const fields = [
  { key: 'name', label: '证书名称', limit: 180 },
  { key: 'number', label: '证书编号', limit: 120 },
  { key: 'standard', label: '认证标准', limit: 180 },
  { key: 'model', label: '适用型号', limit: 240 },
] as const

interface CertificateEditorProps {
  certificate?: Certificate
  initialTarget?: ProductOption
  commonEnabled: boolean
  onClose: (needsRefresh?: boolean) => void
  onSaved: () => void
}

export function CertificateEditor({ certificate, initialTarget, commonEnabled, onClose, onSaved }: CertificateEditorProps) {
  const [values, setValues] = useState({
    name: certificate?.name ?? '', number: certificate?.number ?? '',
    standard: certificate?.standard ?? '', model: certificate?.model ?? '',
    expiresAt: certificate?.expiresAt ?? '', notes: certificate?.notes ?? '',
  })
  const [products, setProducts] = useState(certificate?.products ?? (initialTarget ? [initialTarget] : []))
  const [keepFileIds, setKeepFileIds] = useState(() => certificate?.files.map(file => file.id) ?? [])
  const [files, setFiles] = useState<File[]>([])
  const [saving, setSaving] = useState(false)
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const [error, setError] = useState('')
  const upload = useRef<HTMLInputElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const expiryInput = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const busy = useRef(false)

  function close() {
    if (!busy.current) onClose(needsRefresh)
  }

  function addFiles(incoming: FileList | null) {
    if (!incoming?.length || busy.current || needsRefresh) return
    const next = [...files, ...Array.from(incoming)]
    if (next.length + keepFileIds.length > MAX_FILES) return setError(`每份证书最多保留 ${MAX_FILES} 个附件。`)
    if (next.some(file => !/\.(pdf|jpe?g|png|webp)$/i.test(file.name))) return setError('请使用 PDF、JPG、PNG 或 WebP 文件。')
    if (next.some(file => !file.size || file.size > MAX_FILE_BYTES)) return setError(`请检查空文件或超过 ${MAX_FILE_BYTES / MIB} MB 的附件。`)
    if (next.reduce((sum, file) => sum + file.size, 0) > MAX_NEW_BYTES) return setError(`单次新增附件不能超过 ${MAX_NEW_BYTES / MIB} MB，请分次保存。`)
    setFiles(next)
    setError('')
  }

  async function save() {
    if (busy.current || needsRefresh) return
    if (!values.name.trim()) {
      nameInput.current?.focus()
      return setError('请填写证书名称。')
    }
    if (!expiryInput.current?.validity.valid) {
      expiryInput.current?.focus()
      return setError('请填写完整、有效的到期日期，或清空日期。')
    }
    if (!keepFileIds.length && !files.length) return setError('请至少保留一个证书附件。')
    busy.current = true
    setSaving(true)
    setError('')
    try {
      await saveCertificate({
        ...values, expiresAt: values.expiresAt || null,
        ...(certificate && { id: certificate.id, version: certificate.version }),
        products: products.map(({ id, kind }) => ({ id, kind })), keepFileIds,
      }, files)
    } catch (reason) {
      busy.current = false
      setSaving(false)
      // A lost response can follow a successful commit. Reload before allowing another submission.
      setNeedsRefresh(!(reason instanceof CertificateError) || reason.status >= 500 || [0, 401, 403, 409].includes(reason.status))
      setError(reason instanceof Error ? reason.message : '无法确认保存结果，请检查证书库后再试。')
      return
    }
    onSaved()
  }

  // The dialog can be opened from product forms. Keep its fields and save action independent.
  return <Dialog open onOpenChange={open => { if (!open) close() }}>
    <DialogContent showCloseButton={false}
      className="max-h-[calc(100dvh-1.5rem)] max-w-[min(46rem,calc(100%-1.5rem))] grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-0 bg-white p-0"
      onOpenAutoFocus={event => {
        event.preventDefault()
        trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        nameInput.current?.focus()
      }}
      onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus() }}
      onInteractOutside={event => event.preventDefault()}
      onKeyDown={event => event.stopPropagation()}
      onDragOver={event => event.preventDefault()}
      onDrop={event => { event.preventDefault(); event.stopPropagation(); addFiles(event.dataTransfer.files) }}>
      <DialogHeader className="gap-1 border-b px-4 py-4 pr-16 text-left sm:px-6 sm:pr-16">
        <DialogTitle>{certificate ? '编辑证书' : '新建证书'}</DialogTitle>
        <DialogDescription>仅后台管理员可见。{certificate && '保存后，所有关联产品会同步显示更新。'}</DialogDescription>
        <Button type="button" size="icon" className="absolute top-2 right-2 size-11" variant="ghost"
          disabled={saving} aria-label="关闭证书编辑" onClick={close}><X aria-hidden="true" /></Button>
      </DialogHeader>
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        <fieldset className="min-w-0 space-y-4 p-4 text-sm sm:p-6" disabled={saving || needsRefresh}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ key, label, limit }) => <label key={key} className="grid min-w-0 gap-1.5 font-medium">
              <span>{label}{key === 'name' && <span aria-hidden="true" className="ml-1 text-red-700">*</span>}</span>
              <Input ref={key === 'name' ? nameInput : undefined} className="h-11" autoComplete="off" required={key === 'name'}
                maxLength={limit} value={values[key]} onChange={e => setValues({ ...values, [key]: e.target.value })} />
            </label>)}
            <label className="grid min-w-0 content-start gap-1.5 font-medium">
              有效期至
              <Input ref={expiryInput} type="date" max="9999-12-31" className="h-11" value={values.expiresAt}
                onChange={e => setValues({ ...values, expiresAt: e.target.value })} />
            </label>
            <label className="grid min-w-0 content-start gap-1.5 font-medium">
              内部备注
              <Textarea rows={2} maxLength={3000} className="max-h-44" value={values.notes}
                onChange={e => setValues({ ...values, notes: e.target.value })} />
            </label>
          </div>

          <section className="space-y-2 border-t pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">证书附件（{keepFileIds.length + files.length}/{MAX_FILES}）</h3>
              <input type="file" aria-label="证书附件" multiple hidden ref={upload} accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
              <Button type="button" className="min-h-11" variant="outline" onClick={() => upload.current?.click()}>
                <Upload aria-hidden="true" />选择附件
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              至少保留一个附件。可拖入 PDF、JPG、PNG 或 WebP，单个不超过 {MAX_FILE_BYTES / MIB} MB，单次新增合计不超过 {MAX_NEW_BYTES / MIB} MB。
              <span className="block">PDF 须能直接打开，无需输入密码。支持数字签名、电子签章及限制复制或编辑的 PDF，系统会保留原件。</span>
            </p>
            <ul className="divide-y">
              {certificate?.files.map(file => {
                const kept = keepFileIds.includes(file.id)
                return <li key={file.id} className="flex min-w-0 items-center gap-2">
                  <FileText aria-hidden="true" className="size-4 shrink-0 text-slate-500" />
                  <span className={kept ? 'flex-1 [overflow-wrap:anywhere]' : 'flex-1 text-slate-500 line-through [overflow-wrap:anywhere]'}>{file.filename}</span>
                  <Button type="button" variant="ghost" className="min-h-11 px-3" aria-label={`${kept ? '移除' : '撤销移除'}附件 · ${file.filename}`}
                    onClick={() => setKeepFileIds(kept ? keepFileIds.filter(id => id !== file.id) : [...keepFileIds, file.id])}>
                    {kept ? '移除' : '撤销移除'}
                  </Button>
                </li>
              })}
              {files.map((file, index) => <li key={`${index}:${file.name}`} className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 text-xs text-teal-700">新增</span>
                <span className="flex-1 [overflow-wrap:anywhere]">{file.name}</span>
                <Button type="button" variant="ghost" className="min-h-11 px-3" aria-label={`移除附件 · ${file.name}`}
                  onClick={() => setFiles(files.filter((_, i) => i !== index))}>移除</Button>
              </li>)}
            </ul>
          </section>

          <div className="border-t pt-4">
            <ProductPicker commonEnabled={commonEnabled} selected={products} onChange={setProducts} initialTarget={initialTarget} />
          </div>
        </fieldset>
      </div>
      <footer className="space-y-2 border-t px-4 py-3 sm:px-6">
        {error && <p role="alert" className="max-h-20 overflow-y-auto text-sm text-red-700 [overflow-wrap:anywhere]">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" className="min-h-11" disabled={saving} onClick={close}>
            {needsRefresh ? '关闭并刷新证书' : '取消'}
          </Button>
          <Button type="button" className="min-h-11" disabled={saving || needsRefresh} onClick={save}>
            {saving && <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />}{saving ? '保存中…' : '保存证书'}
          </Button>
        </div>
      </footer>
    </DialogContent>
  </Dialog>
}
