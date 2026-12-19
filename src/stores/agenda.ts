import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  createAppointment,
  deleteAppointment,
  listAppointments,
  updateAppointment,
  type Appointment,
} from '@/lib/appointmentApi'
import type { AppointmentPayload } from '@/lib/schemas'

export const useAgendaStore = defineStore('agenda', () => {
  const items = ref<Appointment[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let lastRange: { from: Date; to: Date } | null = null

  async function load(from: Date, to: Date): Promise<void> {
    lastRange = { from, to }
    loading.value = true
    error.value = null
    try {
      items.value = await listAppointments(from, to)
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Não foi possível carregar a agenda.'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function reload(): Promise<void> {
    if (lastRange) await load(lastRange.from, lastRange.to)
  }

  async function create(payload: AppointmentPayload): Promise<Appointment> {
    const created = await createAppointment(payload)
    await reload()
    return created
  }

  async function update(id: string, payload: AppointmentPayload): Promise<Appointment> {
    const updated = await updateAppointment(id, payload)
    await reload()
    return updated
  }

  async function remove(id: string): Promise<void> {
    await deleteAppointment(id)
    await reload()
  }

  return { items, loading, error, load, reload, create, update, remove }
})
