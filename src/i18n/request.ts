import {hasLocale} from 'next-intl'
import {getRequestConfig} from 'next-intl/server'
import {routing} from './routing'

export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  const messages = (await (
    locale === 'fr' ? import('../messages/fr') : locale === 'es' ? import('../messages/es') : import('../messages/en')
  )).default
  return {locale, messages, timeZone: 'UTC'}
})
