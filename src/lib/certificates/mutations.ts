import 'server-only'

import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isQuotationWorkbenchEnabled } from '@/lib/quotation/feature'
import { checkCommonAccess } from './queries'
import { discardCertificateFiles, storeCertificateFiles } from './storage'
import { CertificateError, MAX_FILES, MAX_PRODUCTS, type CertificateInput, type Command } from './types'

function conflict(): never {
  throw new CertificateError(409, '证书或关联已变更，请刷新后再操作。')
}

// Lock the shared certificate, without invalidating unsaved edits in either product form.
async function claim(tx: Prisma.TransactionClient, id: string, version: number, archive?: boolean) {
  const result = await tx.internalCertificate.updateMany({
    where: { id, version, archived: archive === false },
    data: { version: { increment: 1 }, archived: archive },
  })
  if (!result.count) conflict()
}

export async function changeCertificate(command: Extract<Command, { action: 'link' | 'archive' }>) {
  const { id, version } = command
  if (command.action === 'link' && command.target.kind === 'common') checkCommonAccess()
  return prisma.$transaction(async tx => {
    if (command.action === 'archive') return claim(tx, id, version, command.archived)
    await claim(tx, id, version)
    const data = { certificateId: id, productId: command.target.id }
    const common = command.target.kind === 'common'
    if (!command.linked) {
      const removed = common
        ? await tx.certificateCommonProductLink.deleteMany({ where: data })
        : await tx.certificateProductLink.deleteMany({ where: data })
      if (!removed.count) conflict()
      return
    }
    const row = await tx.internalCertificate.findUniqueOrThrow({
      where: { id }, select: { _count: { select: { products: true, common: true } } },
    })
    if (row._count.products + row._count.common >= MAX_PRODUCTS) {
      throw new CertificateError(400, '证书的关联产品数量已达上限。')
    }
    if (common) await tx.certificateCommonProductLink.create({ data })
    else await tx.certificateProductLink.create({ data })
  })
}

export async function saveCertificate(input: CertificateInput, files: File[], actorId: string) {
  const { id, version, keepFileIds, products, expiresAt, ...fields } = input
  const fileCount = keepFileIds.length + files.length
  if (!fileCount || fileCount > MAX_FILES) throw new CertificateError(400, '请为证书保留 1 至 10 个附件。')
  const shop = products.filter(p => p.kind === 'product')
  const common = products.filter(p => p.kind === 'common')
  if (common.length) checkCommonAccess()
  const commonEnabled = isQuotationWorkbenchEnabled()
  const values = { ...fields, expiresAt: expiresAt ? new Date(expiresAt) : null }

  // No object writes for a stale version or a file from a different certificate.
  if (id) {
    const current = await prisma.internalCertificate.findFirst({
      where: { id, version, archived: false },
      select: { files: { where: { id: { in: keepFileIds }, removedAt: null }, select: { id: true } } },
    })
    if (!current || current.files.length !== keepFileIds.length) conflict()
  }
  const stored = files.length ? await storeCertificateFiles(files) : []
  let readyToCommit = false
  try {
    await prisma.$transaction(async tx => {
      let certificateId: string
      if (id && version) {
        await claim(tx, id, version)
        certificateId = id
        await tx.internalCertificate.update({ where: { id }, data: values })
        // Keep removed originals private. A removed file ID no longer resolves in the download route.
        await tx.internalCertificateFile.updateMany({
          where: { certificateId, removedAt: null, id: { notIn: keepFileIds } },
          data: { removedAt: new Date() },
        })
        await tx.certificateProductLink.deleteMany({ where: { certificateId } })
        if (commonEnabled) {
          await tx.certificateCommonProductLink.deleteMany({ where: { certificateId } })
        } else if (shop.length + await tx.certificateCommonProductLink.count({ where: { certificateId } }) > MAX_PRODUCTS) {
          throw new CertificateError(400, '证书的关联产品数量已达上限。')
        }
      } else {
        const created = await tx.internalCertificate.create({ data: values, select: { id: true } })
        certificateId = created.id
      }
      if (shop.length) await tx.certificateProductLink.createMany({
        data: shop.map(p => ({ certificateId, productId: p.id })),
      })
      if (common.length) await tx.certificateCommonProductLink.createMany({
        data: common.map(p => ({ certificateId, productId: p.id })),
      })
      if (stored.length) await tx.internalCertificateFile.createMany({
        data: stored.map(file => ({ ...file, certificateId, uploadedBy: actorId })),
      })
      readyToCommit = true
    }, { timeout: 15000 })
  } catch (error) {
    // If COMMIT itself failed to respond, a live record may still reference this upload.
    if (!readyToCommit && stored.length) await discardCertificateFiles(stored)
    throw error
  }
}
