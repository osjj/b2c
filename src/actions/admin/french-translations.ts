'use server'

import { Prisma, type TranslationStatus } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth-utils'
import { prisma } from '@/lib/prisma'
import { captureFrenchPublication, finishFrenchPublication, type PublicationKind } from '@/lib/french-publication'
import { FrenchEditorError, readFrenchEditor, writeFrenchEditor, type FrenchEditor, type FrenchEditorInput } from '@/lib/i18n/french-editor'
import { generateFrenchDraft, setFrenchTreeStatus } from '@/lib/i18n/french-authoring'
import { isFrenchExcluded } from '@/lib/i18n/french-release'

const kindSchema = z.enum(['product', 'category', 'blog', 'case', 'solution'])
const idSchema = z.string().trim().min(1).max(200)
const recordSchema = z.object({ kind: kindSchema, id: idSchema })
const statusSchema = z.enum(['DRAFT', 'PUBLISHED'])
const editSchema = z.object({
  fields: z.record(z.string(), z.string()), status: statusSchema, expectedUpdatedAt: z.string().datetime().nullable(),
})
const adminPaths = { product: 'products', category: 'categories', blog: 'blog', case: 'cases', solution: 'solutions' }

type Failure = { ok: false; error: string }
type EditorResult = { ok: true; editor: FrenchEditor } | Failure

function failure(error: unknown): Failure {
  if (error instanceof FrenchEditorError) return { ok: false, error: error.message }
  if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
    return { ok: false, error: '另一位编辑已保存更改，请重新载入后再试。' }
  }
  console.error('[french-editor] Operation failed', error instanceof Error ? error.name : 'Unknown error')
  return { ok: false, error: '操作失败。请检查法语内容和翻译服务配置后重试。' }
}

async function refreshAdmin(before: Awaited<ReturnType<typeof captureFrenchPublication>>) {
  try {
    await finishFrenchPublication(before)
    revalidatePath('/admin/' + adminPaths[before.kind], 'layout')
  } catch {
    throw new FrenchEditorError('翻译已保存，但页面缓存刷新失败。请重新载入后重试。')
  }
}

export async function getFrenchTranslation(kind: PublicationKind, id: string): Promise<EditorResult> {
  await requireAdmin()
  if (!recordSchema.safeParse({ kind, id }).success) return { ok: false, error: '无效的内容记录。' }
  try { return { ok: true, editor: await readFrenchEditor(prisma, kind, id) } }
  catch (error) { return failure(error) }
}

export async function saveFrenchTranslation(kind: PublicationKind, id: string, input: FrenchEditorInput): Promise<EditorResult> {
  await requireAdmin()
  if (!recordSchema.safeParse({ kind, id }).success || !editSchema.safeParse(input).success) {
    return { ok: false, error: '表单数据或发布状态无效。' }
  }
  try {
    const before = await captureFrenchPublication(kind, [id])
    await prisma.$transaction(async tx => {
      await writeFrenchEditor(tx, kind, id, input)
      await setFrenchTreeStatus(tx, kind, id, input.status)
    }, { isolationLevel: 'Serializable' })
    await refreshAdmin(before)
    return { ok: true, editor: await readFrenchEditor(prisma, kind, id) }
  } catch (error) { return failure(error) }
}

export async function generateFrenchTranslation(kind: PublicationKind, id: string): Promise<EditorResult> {
  await requireAdmin()
  if (!recordSchema.safeParse({ kind, id }).success) return { ok: false, error: '无效的内容记录。' }
  try {
    const current = await readFrenchEditor(prisma, kind, id)
    if (current.excluded) throw new FrenchEditorError('此内容已列入法语跳过清单。')
    await generateFrenchDraft(kind, id)
    revalidatePath('/admin/' + adminPaths[kind], 'layout')
    return { ok: true, editor: await readFrenchEditor(prisma, kind, id) }
  } catch (error) { return failure(error) }
}

export async function setFrenchTranslationStatus(kind: PublicationKind, ids: string[], status: TranslationStatus):
  Promise<{ ok: true; updated: number } | Failure> {
  await requireAdmin()
  if (!kindSchema.safeParse(kind).success || !statusSchema.safeParse(status).success || !z.array(idSchema).min(1).max(200).safeParse(ids).success) {
    return { ok: false, error: '请一次选择 1 至 200 条有效记录。' }
  }
  try {
    const selected = [...new Set(ids)]
    const before = await captureFrenchPublication(kind, selected)
    const updated = await prisma.$transaction(async tx => {
      const query = { where: { id: { in: selected }, translations: { some: { locale: 'fr' } } },
        select: { id: true, slug: true } } as const
      let rows: { id: string; slug: string }[]
      switch (kind) {
        case 'product': rows = await tx.product.findMany(query); break
        case 'category': rows = await tx.category.findMany(query); break
        case 'blog': rows = await tx.blogPost.findMany(query); break
        case 'case': rows = await tx.caseStudy.findMany(query); break
        case 'solution': rows = await tx.solution.findMany(query); break
      }
      let count = 0
      for (const row of rows) {
        if (status === 'PUBLISHED' && isFrenchExcluded(kind, row.slug)) continue
        if (await setFrenchTreeStatus(tx, kind, row.id, status)) count++
      }
      return count
    }, { isolationLevel: 'Serializable', timeout: 60000 })
    if (updated) await refreshAdmin(before)
    return { ok: true, updated }
  } catch (error) { return failure(error) }
}
