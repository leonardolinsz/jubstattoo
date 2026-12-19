import { describe, expect, it } from 'vitest'
import { appointmentInputSchema, isRealDate, loginSchema, adminCredentialsSchema } from '../schemas'
import { formatPhone, normalizePhone, whatsappLink } from '../phone'

const base = {
  date: '2026-06-10',
  time: '14:00',
  durationMinutes: 120,
  clientName: 'Maria Silva',
  clientPhone: '(11) 95289-9397',
}

describe('appointmentInputSchema', () => {
  it('aceita um agendamento válido', () => {
    expect(appointmentInputSchema.safeParse(base).success).toBe(true)
  })
  it('rejeita nome com 1 caractere e com mais de 100', () => {
    expect(appointmentInputSchema.safeParse({ ...base, clientName: 'A' }).success).toBe(false)
    expect(appointmentInputSchema.safeParse({ ...base, clientName: 'a'.repeat(101) }).success).toBe(false)
  })
  it('aceita nome com exatamente 2 e 100 caracteres', () => {
    expect(appointmentInputSchema.safeParse({ ...base, clientName: 'Al' }).success).toBe(true)
    expect(appointmentInputSchema.safeParse({ ...base, clientName: 'a'.repeat(100) }).success).toBe(true)
  })
  it('rejeita duração fora de 30 min a 8 h e fora de passos de 30 min', () => {
    expect(appointmentInputSchema.safeParse({ ...base, durationMinutes: 20 }).success).toBe(false)
    expect(appointmentInputSchema.safeParse({ ...base, durationMinutes: 490 }).success).toBe(false)
    expect(appointmentInputSchema.safeParse({ ...base, durationMinutes: 45 }).success).toBe(false)
    expect(appointmentInputSchema.safeParse({ ...base, durationMinutes: 480 }).success).toBe(true)
  })
  it('rejeita data inexistente como 31/02', () => {
    expect(appointmentInputSchema.safeParse({ ...base, date: '2026-02-31' }).success).toBe(false)
    expect(isRealDate('2028-02-29')).toBe(true)
    expect(isRealDate('2027-02-29')).toBe(false)
  })
  it('exige DDD + 10 ou 11 dígitos após remover a máscara', () => {
    expect(appointmentInputSchema.safeParse({ ...base, clientPhone: '(11) 9528-939' }).success).toBe(false)
    expect(appointmentInputSchema.safeParse({ ...base, clientPhone: '(11) 2889-9397' }).success).toBe(true)
  })
})

describe('login e admin', () => {
  it('normaliza e-mail', () => {
    expect(loginSchema.parse({ email: '  Ana@Mail.COM ', password: 'x' }).email).toBe('ana@mail.com')
  })
  it('exige senha de admin com ao menos 12 caracteres', () => {
    expect(adminCredentialsSchema.safeParse({ email: 'a@b.com', password: 'curta' }).success).toBe(false)
    expect(adminCredentialsSchema.safeParse({ email: 'a@b.com', password: 'senha-longa-ok' }).success).toBe(true)
  })
})

describe('telefone e whatsapp', () => {
  it('formata máscara BR', () => {
    expect(formatPhone('11952899397')).toBe('(11) 95289-9397')
    expect(formatPhone('1128899397')).toBe('(11) 2889-9397')
  })
  it('remove não dígitos', () => {
    expect(normalizePhone('(11) 95289-9397')).toBe('11952899397')
  })
  it('monta link wa.me com DDI 55', () => {
    expect(whatsappLink('(11) 95289-9397')).toBe('https://wa.me/5511952899397')
  })
})
