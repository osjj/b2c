import { requireAdmin } from '@/lib/auth-utils'
import { EmailAdminPanel } from '@/components/admin/email-admin-panel'

export default async function AdminEmailPage() {
  await requireAdmin()
  const defaultSender = process.env.SMTP2GO_DEFAULT_SENDER || 'sales@laifappe.com'
  const smtpConfigured = Boolean(process.env.SMTP2GO_API_KEY)

  return <EmailAdminPanel defaultSender={defaultSender} smtpConfigured={smtpConfigured} />
}
