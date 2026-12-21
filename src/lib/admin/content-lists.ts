import 'server-only'

import type { Prisma } from '@prisma/client'
import type { NonDefaultLocale } from '@/i18n/routing'
import { requireAdmin } from '@/lib/auth-utils'
import { prisma } from '@/lib/prisma'
import { frenchListWhere, localeStatusSelection, type FrenchListFilter } from './french-list-filter'

const pageSize = 10

export async function listAdminProducts({ page, search, categoryIds, frStatus, locale = 'fr' }: {
  page: number; search: string; categoryIds: string[]; frStatus: FrenchListFilter; locale?: NonDefaultLocale
}) {
  await requireAdmin()
  const terms = [...new Set(search.trim().toLowerCase().split(/\s+/).filter(Boolean))]
  const where: Prisma.ProductWhereInput = {
    ...frenchListWhere(frStatus, locale),
    ...(categoryIds.length > 0 && { categoryId: { in: categoryIds } }),
    AND: terms.map(term => {
      const contains = term.replace(/[\\%_]/g, '\\$&')
      return { OR: [{ name: { contains, mode: 'insensitive' } }, { sku: { contains, mode: 'insensitive' } }] }
    }),
  }
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize, take: pageSize,
      select: {
        id: true, name: true, slug: true, sku: true, price: true, stock: true, sortOrder: true, isActive: true,
        images: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } }, translations: localeStatusSelection(locale),
      },
    }),
  ])
  return {
    products: rows.map(({ translations, price, ...row }) => ({
      ...row, price: Number(price), frStatus: translations[0]?.status ?? null,
    })),
    pagination: { page, total, totalPages: Math.ceil(total / pageSize) },
  }
}

export async function listAdminSolutions({ page, search, scene, frStatus, locale = 'fr' }: {
  page: number; search: string; scene?: string; frStatus: FrenchListFilter; locale?: NonDefaultLocale
}) {
  await requireAdmin()
  const where: Prisma.SolutionWhereInput = {
    ...frenchListWhere(frStatus, locale),
    ...(scene && scene !== 'all' && { usageScenes: { has: scene } }),
    ...(search && { OR: [{ title: { contains: search, mode: 'insensitive' } }, { slug: { contains: search, mode: 'insensitive' } }] }),
  }
  const [total, rows] = await Promise.all([
    prisma.solution.count({ where }),
    prisma.solution.findMany({
      where, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * pageSize, take: pageSize, include: { translations: localeStatusSelection(locale) },
    }),
  ])
  return {
    solutions: rows.map(({ translations, ...row }) => ({ ...row, frStatus: translations[0]?.status ?? null })),
    pagination: { page, total, totalPages: Math.ceil(total / pageSize) },
  }
}
