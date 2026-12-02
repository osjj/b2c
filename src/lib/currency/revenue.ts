import type { Prisma } from '@prisma/client'

/** Admin revenue uses USD. Historical USD rows predate the exchange-rate snapshot. */
export function storedRevenueUsd(total: Prisma.Decimal | null, currency: string, rate: Prisma.Decimal | null) {
  if (!total) return 0
  if (currency === 'USD') return total.toNumber()
  if (!rate || rate.lte(0)) throw new Error('Missing order exchange rate')
  return total.dividedBy(rate).toNumber()
}
