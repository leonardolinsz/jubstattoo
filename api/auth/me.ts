import type { VercelRequest, VercelResponse } from '@vercel/node'
import { currentUser } from '../../server/lib/auth.js'
import { requireMethod, sendJson } from '../../server/lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (!requireMethod(req, res, 'GET')) return
  const user = await currentUser(req)
  if (!user) {
    sendJson(res, 401, { error: 'Não autenticado' })
    return
  }
  sendJson(res, 200, { email: user.email })
}
