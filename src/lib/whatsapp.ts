import { WHATSAPP_NUMBER, SITE } from '@/content'

export function landingWhatsappUrl(): string {
  const text = encodeURIComponent(SITE.whatsappMessage)
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`
}
