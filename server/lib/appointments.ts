import { getSql } from './db.js'
import type { AppointmentPayload } from '../../src/lib/schemas.js'
import { spWallClockToUtc } from '../../src/lib/tz.js'

export interface AppointmentDto {
  id: string
  clientName: string
  clientPhone: string
  startsAt: string
  endsAt: string
  durationMinutes: number
}

interface AppointmentRow {
  id: string
  client_name: string
  client_phone: string
  starts_at: string
  ends_at: string
  duration_minutes: number
}

// Instantes sempre em ISO UTC, formatados no SQL para não depender do formato do driver.
const SELECT_COLUMNS = `
  id,
  client_name,
  client_phone,
  to_char(starts_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as starts_at,
  to_char(ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as ends_at,
  duration_minutes
`

function toDto(row: AppointmentRow): AppointmentDto {
  return {
    id: row.id,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    durationMinutes: row.duration_minutes,
  }
}

export function computeInterval(payload: AppointmentPayload): { start: Date; end: Date } {
  const start = spWallClockToUtc(payload.date, payload.time)
  const end = new Date(start.getTime() + payload.durationMinutes * 60_000)
  return { start, end }
}

export async function listAppointments(userId: string, from: string, to: string): Promise<AppointmentDto[]> {
  const sql = getSql()
  const rows = (await sql.query(
    `select ${SELECT_COLUMNS} from appointments
     where user_id = $1 and starts_at < $3::timestamptz and ends_at > $2::timestamptz
     order by starts_at asc`,
    [userId, from, to],
  )) as AppointmentRow[]
  return rows.map(toDto)
}

export async function findConflictingAppointment(
  userId: string,
  start: Date,
  end: Date,
  excludeId?: string,
): Promise<AppointmentDto | null> {
  const sql = getSql()
  const rows = (await sql.query(
    `select ${SELECT_COLUMNS} from appointments
     where user_id = $1
       and starts_at < $3::timestamptz
       and ends_at > $2::timestamptz
       and ($4::uuid is null or id <> $4::uuid)
     order by starts_at asc
     limit 1`,
    [userId, start.toISOString(), end.toISOString(), excludeId ?? null],
  )) as AppointmentRow[]
  const row = rows[0]
  return row ? toDto(row) : null
}

export async function insertAppointment(
  userId: string,
  payload: AppointmentPayload,
): Promise<AppointmentDto> {
  const sql = getSql()
  const { start, end } = computeInterval(payload)
  const rows = (await sql.query(
    `insert into appointments (user_id, client_name, client_phone, starts_at, duration_minutes, ends_at)
     values ($1, $2, $3, $4::timestamptz, $5, $6::timestamptz)
     returning ${SELECT_COLUMNS}`,
    [
      userId,
      payload.clientName,
      payload.clientPhone,
      start.toISOString(),
      payload.durationMinutes,
      end.toISOString(),
    ],
  )) as AppointmentRow[]
  const row = rows[0]
  if (!row) throw new Error('insert sem retorno')
  return toDto(row)
}

export async function updateAppointment(
  userId: string,
  id: string,
  payload: AppointmentPayload,
): Promise<AppointmentDto | null> {
  const sql = getSql()
  const { start, end } = computeInterval(payload)
  const rows = (await sql.query(
    `update appointments
     set client_name = $3, client_phone = $4, starts_at = $5::timestamptz,
         duration_minutes = $6, ends_at = $7::timestamptz, updated_at = now()
     where id = $1 and user_id = $2
     returning ${SELECT_COLUMNS}`,
    [
      id,
      userId,
      payload.clientName,
      payload.clientPhone,
      start.toISOString(),
      payload.durationMinutes,
      end.toISOString(),
    ],
  )) as AppointmentRow[]
  const row = rows[0]
  return row ? toDto(row) : null
}

export async function getStartsAt(userId: string, id: string): Promise<Date | null> {
  const sql = getSql()
  const rows = (await sql`
    select starts_at from appointments where id = ${id} and user_id = ${userId} limit 1
  `) as { starts_at: string | Date }[]
  const row = rows[0]
  return row ? new Date(row.starts_at) : null
}

export async function deleteAppointment(userId: string, id: string): Promise<boolean> {
  const sql = getSql()
  const rows = (await sql`
    delete from appointments where id = ${id} and user_id = ${userId} returning id
  `) as { id: string }[]
  return rows.length > 0
}

export function isExclusionViolation(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === '23P01'
}
