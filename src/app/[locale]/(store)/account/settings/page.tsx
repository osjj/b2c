import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { getPageAlternates, localizedOpenGraph } from '@/i18n/metadata'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatDate } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AccountSettingsForm } from '@/components/store/account/account-settings-form'

export async function generateMetadata({params}: LocalePageProps): Promise<Metadata> {
  const {locale} = await getLocaleParams(params)
  const t = await getTranslations({locale, namespace: 'Commerce'})
  const alternates = getPageAlternates('/account/settings', locale)
  return { alternates, openGraph: { ...localizedOpenGraph(locale, alternates.languages), url: alternates.canonical }, title: t('settings') }
}

export default async function AccountSettingsPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Commerce')

  const session = await auth()

  const user = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          email: true,
          name: true,
          phone: true,
          createdAt: true,
        },
      })
    : null

  if (!user) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-4">{t('settings')}</h1>
        <p className="text-muted-foreground">{t('unableToLoadYourAccountSettings')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">{t('accountSettings')}</h1>
        <p className="text-muted-foreground">{t('updateYourBasicAccountInformation')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('profile')}</CardTitle>
        </CardHeader>
        <CardContent>
          <AccountSettingsForm
            email={user.email}
            name={user.name || ''}
            phone={user.phone || ''}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('accountInfo')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm text-muted-foreground">{t('email')}</p>
            <p className="font-medium">{user.email}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('memberSince')}</p>
            <p className="font-medium">{formatDate(user.createdAt, locale)}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
