import type { VercelRequest, VercelResponse } from '@vercel/node'
import { loginSchema } from '../../src/lib/schemas.js'
import { sessionCookie, signSession, SESSION_MAX_AGE_SECONDS } from '../../server/lib/auth.js'
import { clientIp, hasSameOrigin, requireMethod, sendError, sendInternalError, sendJson } from '../../server/lib/http.js'
import { clearLoginAttempts, isLoginBlocked, recordFailedLogin } from '../../server/lib/loginGuard.js'
import { findUserByEmail, verifyPassword } from '../../server/lib/users.js'

const GENERIC_ERROR = 'Credenciais inválidas'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (!requireMethod(req, res, 'POST')) return
  if (!hasSameOrigin(req)) {
    sendError(res, 403, 'Origem não permitida')
    return
  }

  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    sendError(res, 401, GENERIC_ERROR)
    return
  }

  const ip = clientIp(req)
  try {
    if (await isLoginBlocked(ip)) {
      sendError(res, 429, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.')
      return
    }

    const user = await findUserByEmail(parsed.data.email)
    const valid = await verifyPassword(user, parsed.data.password)
    if (!user || !valid) {
      await recordFailedLogin(ip)
      sendError(res, 401, GENERIC_ERROR)
      return
    }

    await clearLoginAttempts(ip)
    const token = await signSession({ id: user.id, email: user.email })
    res.setHeader('Set-Cookie', sessionCookie(token, SESSION_MAX_AGE_SECONDS))
    sendJson(res, 200, { ok: true })
  } catch (err) {
    sendInternalError(res, 'auth/login', err)
  }
}
