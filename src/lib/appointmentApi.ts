import type { AppointmentPayload } from './schemas'

export interface Appointment {
  id: string
  clientName: string
  clientPhone: string
  startsAt: string
  endsAt: string
  durationMinutes: number
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      ...init,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(init.headers as Record<string, string> | undefined) },
    })
  } catch {
    throw new ApiError(0, 'Sem conexão. Verifique sua internet e tente de novo.')
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string } & T
  if (!res.ok) {
    throw new ApiError(res.status, body.error ?? 'Não foi possível concluir a operação.', body.code)
  }
  return body
}

export async function listAppointments(from: Date, to: Date): Promise<Appointment[]> {
  const qs = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() })
  const data = await request<{ items: Appointment[] }>(`/api/appointments?${qs.toString()}`, {
    method: 'GET',
  })
  return data.items
}

export async function createAppointment(payload: AppointmentPayload): Promise<Appointment> {
  const data = await request<{ item: Appointment }>('/api/appointments', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return data.item
}

export async function updateAppointment(id: string, payload: AppointmentPayload): Promise<Appointment> {
  const data = await request<{ item: Appointment }>(`/api/appointments/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return data.item
}

export async function deleteAppointment(id: string): Promise<void> {
  await request<{ ok: true }>(`/api/appointments/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function login(email: string, password: string): Promise<void> {
  await request<{ ok: true }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function logout(): Promise<void> {
  await request<{ ok: true }>('/api/auth/logout', { method: 'POST' })
}

export async function fetchMe(): Promise<{ email: string } | null> {
  try {
    return await request<{ email: string }>('/api/auth/me', { method: 'GET' })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null
    throw err
  }
}
