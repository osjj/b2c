export const salesEmail = 'sales@laifappe.com'
export const storefrontEmails = [salesEmail, 'info@laifappe.com'] as const

function phoneContact(label: string, weChat = false) {
  const digits = label.replace(/\D/g, '')
  return { label, tel: `tel:+${digits}`, whatsapp: `https://wa.me/${digits}`, weChat }
}

export const salesPhone = phoneContact('+86 180 2930 9938', true)
export const storefrontPhones = [salesPhone, phoneContact('+86 188 2591 3441')] as const
