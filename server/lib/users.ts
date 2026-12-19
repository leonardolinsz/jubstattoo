import bcrypt from 'bcryptjs'
import { getSql } from './db.js'

// Hash fixo (custo 12) de uma senha descartável. Usado para gastar o mesmo tempo de bcrypt
// quando o e-mail não existe, evitando enumeração de usuários por diferença de latência.
const DUMMY_HASH = '$2b$12$Q.Y8qpXWEUcuRan1pesJPeMXiFdFygvQobJ9M.Pl01AnUjYMDiv7W'

export interface UserRow {
  id: string
  email: string
  password_hash: string
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const sql = getSql()
  const rows = (await sql`
    select id, email, password_hash from users where email = ${email} limit 1
  `) as UserRow[]
  return rows[0] ?? null
}

export async function verifyPassword(user: UserRow | null, password: string): Promise<boolean> {
  const hash = user?.password_hash ?? DUMMY_HASH
  const ok = await bcrypt.compare(password, hash)
  return user !== null && ok
}
