import { CertificateLibrary } from '@/components/admin/certificates/library'
import { requireAdmin } from '@/lib/auth-utils'

export const dynamic = 'force-dynamic'

export default async function AdminCertificatesPage() {
  await requireAdmin()
  return <CertificateLibrary />
}
