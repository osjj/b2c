'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  BookOpen,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  CatalogFileDTO,
  CatalogLanguage,
  CatalogPageLayout,
  CatalogStatus,
} from '@/lib/catalog-pdf/types'

export interface CatalogSummaryItem {
  id: string
  slug: string
  title: string
  subtitle: string | null
  language: CatalogLanguage
  status: CatalogStatus
  defaultLayout: CatalogPageLayout
  currentVersion: number
  showOnStorefront: boolean
  coverImage: string
  sectionCount: number
  itemCount: number
  latestFile: CatalogFileDTO | null
  updatedAt: string
  createdAt: string
}

export interface CatalogFileListItem extends CatalogFileDTO {
  catalogTitle: string | null
  catalogSlug: string | null
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function CatalogListClient({
  initialCatalogs,
  initialFiles,
}: {
  initialCatalogs: CatalogSummaryItem[]
  initialFiles: CatalogFileListItem[]
}) {
  const router = useRouter()
  const [catalogs, setCatalogs] = useState(initialCatalogs)
  const [files, setFiles] = useState(initialFiles)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [uploadingPdf, setUploadingPdf] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const uploadInputRef = useRef<HTMLInputElement>(null)

  const [newTitle, setNewTitle] = useState('')
  const [newSubtitle, setNewSubtitle] = useState('')
  const [newLanguage, setNewLanguage] = useState<CatalogLanguage>('ENGLISH')
  const [newLayout, setNewLayout] = useState<CatalogPageLayout>('GRID_4')

  async function handleCreate() {
    if (!newTitle.trim()) {
      toast.error('请输入产品目录标题')
      return
    }
    setCreating(true)
    try {
      const res = await fetch('/api/admin/catalogs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          subtitle: newSubtitle.trim() || undefined,
          language: newLanguage,
          defaultLayout: newLayout,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || '创建失败')
      }
      toast.success('产品目录已创建')
      setCreateOpen(false)
      router.push(`/admin/catalogs/${json.data.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '创建目录失败')
    } finally {
      setCreating(false)
    }
  }

  async function handleDuplicate(id: string) {
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/catalogs/${id}/duplicate`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '复制失败')
      toast.success('已复制目录，正在打开编辑器')
      router.push(`/admin/catalogs/${json.data.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '复制目录失败')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDeleteCatalog(id: string, title: string) {
    if (!window.confirm(`确定删除产品目录「${title}」吗？已发布到 R2 的文件记录会保留在文件库中。`)) {
      return
    }
    setBusyId(id)
    try {
      const res = await fetch(`/api/admin/catalogs/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '删除失败')
      setCatalogs((prev) => prev.filter((item) => item.id !== id))
      toast.success('目录已删除')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除目录失败')
    } finally {
      setBusyId(null)
    }
  }

  async function handleUploadExternalPdf(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploadingPdf(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/admin/catalogs/files', {
        method: 'POST',
        body: formData,
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '上传失败')
      setFiles((prev) => [
        { ...json.data, catalogTitle: null, catalogSlug: null },
        ...prev,
      ])
      toast.success('PDF 已上传到 Cloudflare R2')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'PDF 上传失败')
    } finally {
      setUploadingPdf(false)
    }
  }

  async function handleDeleteFile(fileId: string, filename: string) {
    if (!window.confirm(`确定从 Cloudflare R2 和文件库中永久删除「${filename}」吗？`)) {
      return
    }
    setBusyId(fileId)
    try {
      const res = await fetch(`/api/admin/catalogs/files/${fileId}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '删除失败')
      setFiles((prev) => prev.filter((f) => f.id !== fileId))
      toast.success('文件已删除')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除文件失败')
    } finally {
      setBusyId(null)
    }
  }

  function copyLink(url: string) {
    void navigator.clipboard.writeText(url)
    toast.success('已复制 R2 公开下载链接')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">PDF 产品目录中心</h1>
          <p className="text-sm text-muted-foreground">
            制作与更新 B2B 工业品画册目录，支持本地导出 PDF 或发布到 Cloudflare R2 文件系统。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={uploadInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleUploadExternalPdf}
          />
          <Button
            variant="outline"
            disabled={uploadingPdf}
            onClick={() => uploadInputRef.current?.click()}
          >
            {uploadingPdf ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            上传外部 PDF 到 R2
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            新建产品目录
          </Button>
        </div>
      </div>

      <Tabs defaultValue="catalogs">
        <TabsList>
          <TabsTrigger value="catalogs" className="gap-2">
            <BookOpen className="h-4 w-4" />
            目录项目 ({catalogs.length})
          </TabsTrigger>
          <TabsTrigger value="files" className="gap-2">
            <FolderOpen className="h-4 w-4" />
            R2 文件库 ({files.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalogs" className="mt-4">
          {catalogs.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <BookOpen className="mb-3 h-10 w-10 text-muted-foreground/60" />
                <p className="font-medium">还没有创建任何 PDF 产品目录</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  点击右上角「新建产品目录」，可从商城商品、报价产品库导入或手动录入产品。
                </p>
                <Button className="mt-4" onClick={() => setCreateOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  立即新建
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {catalogs.map((catalog) => (
                <Card key={catalog.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{catalog.title}</CardTitle>
                        <CardDescription className="mt-1 truncate text-xs">
                          /{catalog.slug}
                        </CardDescription>
                      </div>
                      <Badge variant={catalog.status === 'PUBLISHED' ? 'default' : 'secondary'}>
                        {catalog.status === 'PUBLISHED' ? `已发布 v${catalog.currentVersion}` : '草稿'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>{catalog.sectionCount} 个章节</span>
                      <span>·</span>
                      <span>{catalog.itemCount} 个产品</span>
                      <span>·</span>
                      <span>{catalog.defaultLayout}</span>
                      <span>·</span>
                      <span>{catalog.language}</span>
                    </div>

                    {catalog.latestFile && (
                      <div className="rounded-md border bg-muted/40 p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium">{catalog.latestFile.filename}</span>
                          <span className="shrink-0 text-muted-foreground">
                            {formatBytes(catalog.latestFile.sizeBytes)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => copyLink(catalog.latestFile!.publicUrl)}
                          >
                            <Copy className="mr-1 h-3 w-3" />
                            复制 R2 链接
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" asChild>
                            <a href={catalog.latestFile.publicUrl} target="_blank" rel="noreferrer">
                              <ExternalLink className="mr-1 h-3 w-3" />
                              打开
                            </a>
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t pt-3">
                      <span className="text-xs text-muted-foreground">
                        更新于 {formatDate(catalog.updatedAt)}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button size="sm" asChild>
                          <Link href={`/admin/catalogs/${catalog.id}`}>编辑</Link>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="复制目录"
                          disabled={busyId === catalog.id}
                          onClick={() => handleDuplicate(catalog.id)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="删除目录"
                          disabled={busyId === catalog.id}
                          onClick={() => handleDeleteCatalog(catalog.id, catalog.title)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="files" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cloudflare R2 目录文件库</CardTitle>
              <CardDescription>
                所有通过编辑器发布生成的目录版本，以及手动上传的外部 PDF 文件都会统一保存在这里。
              </CardDescription>
            </CardHeader>
            <CardContent>
              {files.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  暂无已上传到 R2 的目录 PDF 文件。
                </div>
              ) : (
                <div className="divide-y">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate font-medium">{file.filename}</span>
                          <Badge variant={file.source === 'GENERATED' ? 'default' : 'outline'}>
                            {file.source === 'GENERATED'
                              ? `系统生成${file.version ? ` v${file.version}` : ''}`
                              : '手动上传'}
                          </Badge>
                          {file.isLatest && <Badge variant="secondary">最新版</Badge>}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span>{formatBytes(file.sizeBytes)}</span>
                          {file.pageCount ? <span>{file.pageCount} 页</span> : null}
                          {file.catalogTitle ? <span>所属目录：{file.catalogTitle}</span> : null}
                          <span>{formatDate(file.createdAt)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => copyLink(file.publicUrl)}>
                          <Copy className="mr-1.5 h-3.5 w-3.5" />
                          复制链接
                        </Button>
                        <Button size="sm" variant="outline" asChild>
                          <a href={file.publicUrl} target="_blank" rel="noreferrer">
                            <Download className="mr-1.5 h-3.5 w-3.5" />
                            下载
                          </a>
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          disabled={busyId === file.id}
                          onClick={() => handleDeleteFile(file.id, file.filename)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建 PDF 产品目录</DialogTitle>
            <DialogDescription>
              设置基础信息后进入画册编辑器，后续所有参数均可随时修改。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="catalog-title">目录标题 *</Label>
              <Input
                id="catalog-title"
                placeholder="例如：2026 Industrial PPE Product Catalog"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="catalog-subtitle">副标题（可选）</Label>
              <Input
                id="catalog-subtitle"
                placeholder="例如：Safety Footwear, Gloves & Head Protection"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>目录语言</Label>
                <Select
                  value={newLanguage}
                  onValueChange={(v) => setNewLanguage(v as CatalogLanguage)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ENGLISH">英文 (English)</SelectItem>
                    <SelectItem value="BILINGUAL">中英双语 (Bilingual)</SelectItem>
                    <SelectItem value="CHINESE">中文 (Chinese)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>默认产品页版式</Label>
                <Select
                  value={newLayout}
                  onValueChange={(v) => setNewLayout(v as CatalogPageLayout)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GRID_12">12 品/页 (3×4 极密画册)</SelectItem>
                    <SelectItem value="GRID_9">9 品/页 (3×3 高密度画册)</SelectItem>
                    <SelectItem value="GRID_6">6 品/页 (2×3 紧凑画册)</SelectItem>
                    <SelectItem value="GRID_4">4 品/页 (工业画册主力)</SelectItem>
                    <SelectItem value="GRID_2">2 品/页 (重点参数型)</SelectItem>
                    <SelectItem value="DETAIL_1">1 品/页 (单品规格书)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              取消
            </Button>
            <Button disabled={creating} onClick={handleCreate}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              创建并编辑
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
