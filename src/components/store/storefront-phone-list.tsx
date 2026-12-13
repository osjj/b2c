import { MessageCircle, Phone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { storefrontPhones } from '@/lib/storefront-contacts'
import styles from './storefront-phone-list.module.css'

export function StorefrontPhoneList({ showWeChat = false }: { showWeChat?: boolean }) {
  const t = useTranslations('Home')

  return (
    <ul className={styles.list} aria-label={t('phoneAndWhatsApp')}>
      {storefrontPhones.map(({ label, tel, whatsapp, weChat }, index) => {
        const line = t('phoneLine', { line: index + 1 })
        return (
          <li key={tel} className={styles.row}>
            <a className={styles.call} href={tel} title={t('callNumber', { number: label })}>
              <span className={styles.line}>
                <Phone size={13} aria-hidden="true" />
                {line}
                {showWeChat && weChat && <span className={styles.weChat}>+ WeChat</span>}
              </span>
              <span className={styles.number} dir="ltr">{label}</span>
            </a>
            <a
              className={styles.whatsapp}
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t('whatsapp')} · ${line} · ${label}`}
            >
              <MessageCircle size={15} aria-hidden="true" />
              {t('whatsapp')}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
