import type { VercelRequest, VercelResponse } from '@vercel/node'

export function sendJson(res: VercelResponse, status: number, body: unknown): void {
  res.status(status).setHeader('Cache-Control', 'no-store').json(body)
}

export function sendError(res: VercelResponse, status: number, message: string): void {
  sendJson(res, status, { error: message })
}

export function sendInternalError(res: VercelResponse, scope: string, err: unknown): void {
  // Só o tipo do erro: nunca stack, SQL ou dados pessoais nos logs.
  const kind = err instanceof Error ? err.name : 'unknown'
  console.error(`[${scope}] falha interna (${kind})`)
  sendError(res, 500, 'Erro interno. Tente novamente.')
}

export function firstHeader(req: VercelRequest, name: string): string | undefined {
  const value = req.headers[name]
  return Array.isArray(value) ? value[0] : value
}

// x-real-ip é definido pela borda da Vercel; o primeiro item do x-forwarded-for pode ser forjado.
export function clientIp(req: VercelRequest): string {
  const real = firstHeader(req, 'x-real-ip')
  if (real) return real.trim()
  const forwarded = firstHeader(req, 'x-forwarded-for')
  return forwarded?.split(',').at(-1)?.trim() || req.socket.remoteAddress || 'unknown'
}

// CSRF: além do SameSite=Strict, toda rota que altera dados exige Origin igual ao host.
export function hasSameOrigin(req: VercelRequest): boolean {
  const origin = firstHeader(req, 'origin')
  const host = firstHeader(req, 'x-forwarded-host') ?? firstHeader(req, 'host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export function requireMethod(req: VercelRequest, res: VercelResponse, method: string): boolean {
  if (req.method === method) return true
  res.setHeader('Allow', method)
  sendError(res, 405, 'Método não permitido')
  return false
}
