import { z } from 'zod'

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
export const MIN_DURATION = 30
export const MAX_DURATION = 480

export function isRealDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email())

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
})

export const adminCredentialsSchema = z.object({
  email: emailSchema,
  password: z.string().min(12, 'A senha precisa ter ao menos 12 caracteres').max(200),
})

export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10,11}$/, 'Informe DDD + telefone (10 ou 11 dígitos)'))

export const appointmentInputSchema = z.object({
  date: z.string().refine(isRealDate, 'Data inválida'),
  time: z.string().regex(TIME_RE, 'Horário inválido'),
  durationMinutes: z
    .number()
    .int()
    .min(MIN_DURATION)
    .max(MAX_DURATION)
    .refine((m) => m % 30 === 0, 'Duração deve ser em passos de 30 min'),
  clientName: z.string().trim().min(2, 'Nome precisa ter ao menos 2 caracteres').max(100),
  clientPhone: phoneSchema,
  confirmPastDate: z.boolean().default(false),
})

export type AppointmentInput = z.input<typeof appointmentInputSchema>
export type AppointmentPayload = z.output<typeof appointmentInputSchema>

export const rangeSchema = z.object({
  from: z.iso.datetime(),
  to: z.iso.datetime(),
})

export const uuidSchema = z.uuid()
