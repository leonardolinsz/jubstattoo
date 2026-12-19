export function normalizePhone(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11)
}

// Máscara BR: (11) 95289-9397 (celular) ou (11) 2889-9397 (fixo, 10 dígitos).
export function formatPhone(value: string): string {
  const d = normalizePhone(value)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`
  const ddd = d.slice(0, 2)
  const rest = d.slice(2)
  if (rest.length <= 4) return `(${ddd}) ${rest}`
  const split = rest.length > 8 ? 5 : 4
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`
}

export function whatsappLink(phone: string, message?: string): string {
  const digits = normalizePhone(phone)
  const withCountry = digits.startsWith('55') && digits.length > 11 ? digits : `55${digits}`
  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${withCountry}${query}`
}
