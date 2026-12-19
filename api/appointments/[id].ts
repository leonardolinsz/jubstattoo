import type { VercelRequest, VercelResponse } from '@vercel/node'
import { appointmentInputSchema, uuidSchema } from '../../src/lib/schemas.js'
import { requireUser } from '../../server/lib/auth.js'
import {
  computeInterval,
  deleteAppointment,
  findConflictingAppointment,
  getStartsAt,
  isExclusionViolation,
  updateAppointment,
} from '../../server/lib/appointments.js'
import { hasSameOrigin, sendError, sendInternalError, sendJson } from '../../server/lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'PUT' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'PUT, DELETE')
    sendError(res, 405, 'Método não permitido')
    return
  }

  const user = await requireUser(req, res)
  if (!user) return

  if (!hasSameOrigin(req)) {
    sendError(res, 403, 'Origem não permitida')
    return
  }

  const idParsed = uuidSchema.safeParse(req.query['id'])
  if (!idParsed.success) {
    sendError(res, 404, 'Agendamento não encontrado')
    return
  }
  const id = idParsed.data

  try {
    if (req.method === 'DELETE') {
      const removed = await deleteAppointment(user.id, id)
      if (!removed) {
        sendError(res, 404, 'Agendamento não encontrado')
        return
      }
      sendJson(res, 200, { ok: true })
      return
    }

    const parsed = appointmentInputSchema.safeParse(req.body)
    if (!parsed.success) {
      sendError(res, 400, parsed.error.issues[0]?.message ?? 'Dados inválidos')
      return
    }
    const payload = parsed.data

    const { start, end } = computeInterval(payload)
    const previousStart = await getStartsAt(user.id, id)
    if (!previousStart) {
      sendError(res, 404, 'Agendamento não encontrado')
      return
    }
    const movedToPast = start.getTime() < Date.now() && start.getTime() !== previousStart.getTime()
    if (movedToPast && !payload.confirmPastDate) {
      sendJson(res, 422, { error: 'Data passada: confirme para continuar', code: 'PAST_DATE' })
      return
    }

    const conflict = await findConflictingAppointment(user.id, start, end, id)
    if (conflict) {
      sendJson(res, 409, {
        error: `Conflito com o agendamento de ${conflict.clientName}`,
      })
      return
    }

    try {
      const updated = await updateAppointment(user.id, id, payload)
      if (!updated) {
        sendError(res, 404, 'Agendamento não encontrado')
        return
      }
      sendJson(res, 200, { item: updated })
    } catch (err) {
      if (isExclusionViolation(err)) {
        sendError(res, 409, 'Este horário acabou de ser ocupado. Escolha outro.')
        return
      }
      throw err
    }
  } catch (err) {
    sendInternalError(res, 'appointments/[id]', err)
  }
}
