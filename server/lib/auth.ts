import type { VercelRequest, VercelResponse } from '@vercel/node'
import { SignJWT, jwtVerify } from 'jose'
import { firstHeader, sendError } from './http.js'

export const SESSION_COOKIE = 'jt_session'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7

export interface SessionUser {
  id: string
  email: string
}

function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error('JWT_SECRET ausente ou menor que 32 bytes')
  }
  return new TextEncoder().encode(secret)
}

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${String(SESSION_MAX_AGE_SECONDS)}s`)
    .sign(secretKey())
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] })
    if (typeof payload.sub !== 'string' || typeof payload['email'] !== 'string') return null
    return { id: payload.sub, email: payload['email'] }
  } catch {
    return null
  }
}

export function readCookie(req: VercelRequest, name: string): string | undefined {
  const header = firstHeader(req, 'cookie')
  if (!header) return undefined
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim())
  }
  return undefined
}

export function sessionCookie(value: string, maxAge: number): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${String(maxAge)}`
}

export async function currentUser(req: VercelRequest): Promise<SessionUser | null> {
  const token = readCookie(req, SESSION_COOKIE)
  return token ? verifySession(token) : null
}

// Retorna o usuário logado ou responde 401 e devolve null.
export async function requireUser(req: VercelRequest, res: VercelResponse): Promise<SessionUser | null> {
  const user = await currentUser(req)
  if (!user) {
    sendError(res, 401, 'Sessão expirada. Entre novamente.')
    return null
  }
  return user
}
