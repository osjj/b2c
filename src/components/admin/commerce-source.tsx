import type { Prisma } from '@prisma/client'

interface CommerceSourceProps {
  locale: string
  currency: string
  exchangeRate: Prisma.Decimal | null
}

export function CommerceSource({ locale, currency, exchangeRate }: CommerceSourceProps) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      <dt className="text-muted-foreground">客户语言</dt><dd>{locale}</dd>
      <dt className="text-muted-foreground">客户币种</dt><dd>{currency}</dd>
      <dt className="text-muted-foreground">提交时汇率</dt>
      <dd>{exchangeRate ? `1 USD = ${exchangeRate.toString()} ${currency}` : '历史记录未保存汇率'}</dd>
    </dl>
  )
}
