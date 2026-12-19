import { getSql } from './db.js'
import { LOGIN_WINDOW_MINUTES, shouldBlockLogin } from './rateLimit.js'

export async function isLoginBlocked(ip: string): Promise<boolean> {
  const sql = getSql()
  const rows = (await sql`
    select count(*)::int as failures
    from login_attempts
    where ip = ${ip}
      and attempted_at > now() - make_interval(mins => ${LOGIN_WINDOW_MINUTES})
  `) as { failures: number }[]
  return shouldBlockLogin(rows[0]?.failures ?? 0)
}

export async function recordFailedLogin(ip: string): Promise<void> {
  const sql = getSql()
  await sql`insert into login_attempts (ip) values (${ip})`
  await sql`
    delete from login_attempts
    where ip = ${ip}
      and attempted_at < now() - make_interval(mins => ${LOGIN_WINDOW_MINUTES})
  `
}

export async function clearLoginAttempts(ip: string): Promise<void> {
  const sql = getSql()
  await sql`delete from login_attempts where ip = ${ip}`
}
