'use client'

import { useRef, useState } from 'react'
import { FileText } from 'lucide-react'
import { loadCommonQuotationProductDetails } from '@/actions/admin/common-quotation-products'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { commonProductDetailsSchema, type CommonProductDetails } from '@/lib/quotation/common-product-details'
import { ProductCertificates } from '../certificates/product-panel'

function Field({ label, value }: { label: string; value?: string | null }) {
  return <div className="min-w-0 space-y-1">
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className="whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{value || '未填写'}</dd>
  </div>
}

const statusLabels = { DRAFT: '草稿', ACTIVE: '已启用', INACTIVE: '已停用' }

function ProductDetails({ product }: { product: CommonProductDetails }) {
  return <div className="space-y-5">
    <div>
      <h3 className="font-semibold [overflow-wrap:anywhere]">{product.nameEn || product.nameZh || '未命名产品'}</h3>
      {product.nameEn && product.nameZh && product.nameEn !== product.nameZh &&
        <p className="mt-1 text-sm text-slate-600 [overflow-wrap:anywhere]">{product.nameZh}</p>}
    </div>
    <dl className="grid gap-4 rounded-lg bg-slate-50 p-4">
      <Field label="商品来源" value={product.productSource} />
      <Field label="成本价（多行文本）" value={product.costPriceText} />
    </dl>
    <ProductCertificates readOnly product={{ kind: 'common', id: product.id, name: product.nameEn || product.nameZh || '未命名产品', code: product.internalNumber }} />
    <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Field label="默认报价单价" value={`${product.currency} ${product.unitPrice}`} />
      <Field label="默认成本单价" value={product.unitCost != null ? `${product.currency} ${product.unitCost}` : null} />
      <Field label="单位" value={product.unit} />
      <Field label="产品编号" value={product.internalNumber} />
      <Field label="产品分类" value={product.category || '未分类'} />
      <Field label="状态" value={statusLabels[product.status]} />
      {product.model && <Field label="型号" value={product.model} />}
      {product.sku && <Field label="SKU" value={product.sku} />}
      {product.moq && <Field label="最小起订量" value={product.moq} />}
    </dl>
    <dl className="grid gap-4 border-t pt-4">
      <Field label="规格" value={product.specifications} />
      <Field label="产品描述" value={product.description} />
      <Field label="包装" value={product.packaging} />
      {product.standards && <Field label="标准" value={product.standards} />}
      {product.certificates && <Field label="认证" value={product.certificates} />}
      {product.internalNotes && <Field label="内部备注" value={product.internalNotes} />}
    </dl>
    {product.sources.length > 0 && <section className="space-y-3 border-t pt-4">
      <h3 className="text-sm font-semibold">来源记录</h3>
      {product.sources.map((source, index) => <dl key={index} className="grid gap-2 rounded-lg bg-slate-50 p-3">
        <Field label="来源类型" value={source.sourceType} />
        {source.supplierName && <Field label="供应商" value={source.supplierName} />}
        {source.sourceUrl && <Field label="来源链接" value={source.sourceUrl} />}
        {source.notes && <Field label="来源备注" value={source.notes} />}
        <Field label="记录时间" value={new Date(source.createdAt).toLocaleString('zh-CN')} />
      </dl>)}
    </section>}
    {product.costRecords.length > 0 && <section className="space-y-3 border-t pt-4">
      <h3 className="text-sm font-semibold">成本记录</h3>
      {product.costRecords.map((record, index) => <dl key={index} className="grid gap-2 rounded-lg bg-slate-50 p-3">
        <Field label="成本金额" value={`${record.currency} ${record.amount}`} />
        <Field label="生效时间" value={new Date(record.effectiveAt).toLocaleString('zh-CN')} />
        {record.exchangeRate && <Field label="汇率" value={record.exchangeRate} />}
        {record.notes && <Field label="成本备注" value={record.notes} />}
      </dl>)}
    </section>}
  </div>
}

export function CommonProductDetailsDialog({ productId, position }: { productId: string; position: number }) {
  const requestId = useRef(0)
  const [product, setProduct] = useState<CommonProductDetails | null>(null)
  const [error, setError] = useState('')

  async function load() {
    const current = ++requestId.current
    setError('')
    setProduct(null)
    try {
      const result = await loadCommonQuotationProductDetails(productId)
      if (current !== requestId.current) return
      if (!result.success) {
        setError(result.code === 'NOT_FOUND' ? '找不到这条常用产品记录。' : '无法读取常用产品详情，请重新加载。')
        return
      }
      const details = commonProductDetailsSchema.safeParse(result.data)
      if (details.success && details.data.id === productId) setProduct(details.data)
      else setError('常用产品资料无法读取，请重新加载。')
    } catch {
      if (current === requestId.current) setError('加载失败，请检查网络后重新加载。')
    }
  }

  return <Dialog onOpenChange={(open) => { if (open) void load(); else requestId.current++ }}>
    <DialogTrigger asChild>
      <Button type="button" variant="outline" className="min-h-11 bg-white" aria-label={`查看详情 · 第 ${position} 项常用产品`}>
        <FileText aria-hidden="true" className="size-4" />查看详情
      </Button>
    </DialogTrigger>
    <DialogContent showCloseButton={false} className="grid max-h-[calc(100dvh-2rem)] max-w-[min(40rem,calc(100%-2rem))] grid-rows-[auto_minmax(0,1fr)] gap-0 p-0">
      <div className="border-b px-5 py-4 pr-20">
        <DialogTitle>常用产品详情</DialogTitle>
        <DialogDescription className="mt-1">常用产品库的当前资料，仅后台可见。</DialogDescription>
        <DialogClose asChild><Button type="button" variant="ghost" className="absolute right-2 top-2 min-h-11">关闭</Button></DialogClose>
      </div>
      <div role="region" aria-label="产品资料" tabIndex={product ? 0 : undefined} className="min-h-0 overflow-y-auto overscroll-contain rounded-b-lg p-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-600">
        {product ? <ProductDetails product={product} /> : error ? <div className="space-y-3">
          <p role="alert" className="text-sm text-red-700">{error}</p>
          <Button type="button" variant="outline" onClick={load}>重新加载</Button>
        </div> : <p role="status" className="text-sm text-slate-500">正在加载产品详情…</p>}
      </div>
    </DialogContent>
  </Dialog>
}
