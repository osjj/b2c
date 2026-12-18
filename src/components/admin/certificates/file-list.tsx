import { Download, Eye, FileImage, FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { CertificateFile } from '@/lib/certificates/types'

export function ExpiryBadge({ expiresAt }: { expiresAt: string | null }) {
  if (!expiresAt) return <Badge variant="outline" className="font-normal text-slate-500">未填有效期</Badge>
  const today = new Date().toISOString().slice(0, 10)
  const days = (Date.parse(expiresAt) - Date.parse(today)) / 86_400_000
  const color = days < 0
    ? 'border-red-200 bg-red-50 text-red-800'
    : days <= 30 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-teal-200 bg-teal-50 text-teal-900'
  const label = days < 0 ? '已过期' : days === 0 ? '今天到期' : days <= 30 ? `${days} 天后到期` : '有效至'
  return <Badge variant="outline" className={`flex-wrap justify-start whitespace-normal ${color}`}>
    {label} <time dateTime={expiresAt}>{expiresAt}</time>
  </Badge>
}

function fileSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function CertificateFiles({ files }: { files: CertificateFile[] }) {
  return <ul className="min-w-0 divide-y divide-slate-100">
    {files.map(file => {
      const url = `/api/admin/certificates/files/${encodeURIComponent(file.id)}`
      const isPdf = file.contentType === 'application/pdf'
      const Icon = isPdf ? FileText : FileImage
      return <li key={file.id} className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 py-1.5">
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-2">
          <Icon aria-hidden="true" className={`size-4 shrink-0 ${isPdf ? 'text-red-700' : 'text-teal-700'}`} />
          <div className="min-w-0">
            <p className="text-sm leading-5 [overflow-wrap:anywhere]">{file.filename}</p>
            <p className="text-xs text-slate-500">{fileSize(file.sizeBytes)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button asChild variant="ghost" size="sm" className="min-h-11 text-teal-800">
            <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`预览 ${file.filename}（新窗口）`}>
              <Eye aria-hidden="true" />预览
            </a>
          </Button>
          <Button asChild variant="ghost" size="sm" className="min-h-11 text-slate-700">
            <a href={`${url}?download=1`} download target="_blank" rel="noopener noreferrer" aria-label={`下载 ${file.filename}`}>
              <Download aria-hidden="true" />下载
            </a>
          </Button>
        </div>
      </li>
    })}
  </ul>
}
