import { getLocaleParams, type LocalePageProps } from '@/i18n/params'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'
import { auth } from '@/lib/auth'
import { getCartItems } from '@/actions/cart'
import { getUserAddresses } from '@/actions/addresses'
import { CheckoutForm } from '@/components/store/checkout/checkout-form'

export default async function CheckoutPage({ params }: LocalePageProps) {
  const { locale } = await getLocaleParams(params)
  setRequestLocale(locale)
  const t = await getTranslations('Commerce')

  const [session, cartItems, addresses] = await Promise.all([
    auth(),
    getCartItems(locale),
    getUserAddresses(),
  ])

  // Redirect to cart if empty
  if (cartItems.length === 0) {
    redirect({ href: '/cart', locale })
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-8">{t('checkout')}</h1>

      <CheckoutForm
        user={session?.user}
        cartItems={cartItems}
        addresses={addresses}
      />
    </div>
  )
}
