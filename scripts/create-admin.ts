import bcrypt from 'bcryptjs'
import { neon } from '@neondatabase/serverless'
import { adminCredentialsSchema } from '../src/lib/schemas'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL não definida.')
  process.exit(1)
}

const parsed = adminCredentialsSchema.safeParse({
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
})
if (!parsed.success) {
  console.error('ADMIN_EMAIL inválido ou ADMIN_PASSWORD com menos de 12 caracteres.')
  process.exit(1)
}

const { email, password } = parsed.data
const sql = neon(url)
const hash = await bcrypt.hash(password, 12)

await sql`
  insert into users (email, password_hash)
  values (${email}, ${hash})
  on conflict (email) do update set password_hash = excluded.password_hash
`

console.log(`admin pronto: ${email}`)
