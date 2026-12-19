import type { VercelRequest, VercelResponse } from '@vercel/node'
import { appointmentInputSchema, rangeSchema } from '../../src/lib/schemas.js'
import { requireUser } from '../../server/lib/auth.js'
import {
  computeInterval,
  findConflictingAppointment,
  insertAppointment,
  isExclusionViolation,
  listAppointments,
} from '../../server/lib/appointments.js'
import { hasSameOrigin, sendError, sendInternalError, sendJson } from '../../server/lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    sendError(res, 405, 'Método não permitido')
    return
  }

  const user = await requireUser(req, res)
  if (!user) return

  try {
    if (req.method === 'GET') {
      const range = rangeSchema.safeParse(req.query)
      if (!range.success) {
        sendError(res, 400, 'Período inválido')
        return
      }
      const items = await listAppointments(user.id, range.data.from, range.data.to)
      sendJson(res, 200, { items })
      return
    }

    if (!hasSameOrigin(req)) {
      sendError(res, 403, 'Origem não permitida')
      return
    }

    const parsed = appointmentInputSchema.safeParse(req.body)
    if (!parsed.success) {
      sendError(res, 400, parsed.error.issues[0]?.message ?? 'Dados inválidos')
      return
    }
    const payload = parsed.data

    const { start, end } = computeInterval(payload)
    if (start.getTime() < Date.now() && !payload.confirmPastDate) {
      sendJson(res, 422, { error: 'Data passada: confirme para continuar', code: 'PAST_DATE' })
      return
    }

    const conflict = await findConflictingAppointment(user.id, start, end)
    if (conflict) {
      sendJson(res, 409, {
        error: `Conflito com o agendamento de ${conflict.clientName} (${formatRange(conflict.startsAt, conflict.endsAt)})`,
      })
      return
    }

    try {
      const created = await insertAppointment(user.id, payload)
      sendJson(res, 201, { item: created })
    } catch (err) {
      if (isExclusionViolation(err)) {
        sendError(res, 409, 'Este horário acabou de ser ocupado. Escolha outro.')
        return
      }
      throw err
    }
  } catch (err) {
    sendInternalError(res, 'appointments', err)
  }
}

function formatRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${fmt.format(new Date(startIso))} às ${fmt.format(new Date(endIso))}`
}
