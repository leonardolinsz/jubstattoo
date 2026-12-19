import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sessionCookie } from '../../server/lib/auth.js'
import { hasSameOrigin, requireMethod, sendError, sendJson } from '../../server/lib/http.js'

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (!requireMethod(req, res, 'POST')) return
  if (!hasSameOrigin(req)) {
    sendError(res, 403, 'Origem não permitida')
    return
  }
  res.setHeader('Set-Cookie', sessionCookie('', 0))
  sendJson(res, 200, { ok: true })
}
