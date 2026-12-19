<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { CalendarOptions, DateSelectArg, DatesSetArg, EventClickArg, EventInput } from '@fullcalendar/core'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import { useAgendaStore } from '@/stores/agenda'
import { ApiError, logout } from '@/lib/appointmentApi'
import { spWallClockToUtc, formatSpDate, formatSpTime, spIsoLocal, formatDuration } from '@/lib/tz'
import { whatsappLink } from '@/lib/phone'
import { findConflict, type Interval } from '@/lib/conflict'
import type { Appointment } from '@/lib/appointmentApi'
import type { AppointmentPayload } from '@/lib/schemas'
import { markSession } from '@/router'
import AppointmentForm from '@/components/agenda/AppointmentForm.vue'
import MiniCalendar from '@/components/agenda/MiniCalendar.vue'
import type { FormValues } from '@/lib/agendaForm'
import ModalDialog from '@/components/ui/ModalDialog.vue'

const router = useRouter()
const store = useAgendaStore()
const calendarRef = ref<InstanceType<typeof FullCalendar> | null>(null)
const calendarTitle = ref('')
const currentView = ref<'timeGridWeek' | 'timeGridDay' | 'dayGridMonth'>('timeGridWeek')
const focusDate = ref(new Date())

function calendarApi() {
  return calendarRef.value?.getApi()
}

function goPrev(): void {
  calendarApi()?.prev()
}

function goNext(): void {
  calendarApi()?.next()
}

function goToday(): void {
  calendarApi()?.today()
}

function changeView(view: 'timeGridWeek' | 'timeGridDay' | 'dayGridMonth'): void {
  currentView.value = view
  calendarApi()?.changeView(view)
}

function jumpTo(date: Date): void {
  focusDate.value = date
  calendarApi()?.gotoDate(date)
}

const upcoming = computed(() => {
  const now = Date.now()
  return store.items
    .filter((a) => new Date(a.endsAt).getTime() >= now)
    .slice()
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 5)
})

const periodTotals = computed(() => {
  const count = store.items.length
  const minutes = store.items.reduce((sum, a) => sum + a.durationMinutes, 0)
  return { count, hours: Math.floor(minutes / 60), mins: minutes % 60 }
})

// contagem de atendimentos por dia civil de São Paulo (chave YYYY-MM-DD) para as bolinhas
const dayCounts = computed<Record<string, number>>(() => {
  const out: Record<string, number> = {}
  for (const a of store.items) {
    const key = formatSpDate(a.startsAt)
    out[key] = (out[key] ?? 0) + 1
  }
  return out
})

const modal = ref<null | { mode: 'create' } | { mode: 'edit'; item: Appointment } | { mode: 'detail'; item: Appointment }>(null)
const formInitial = ref<FormValues>(emptyForm())
const submitting = ref(false)
const formError = ref<string | null>(null)
const needsPastConfirm = ref(false)
const pendingPayload = ref<AppointmentPayload | null>(null)
const deleting = ref(false)
const confirmDelete = ref(false)
const visibleRange = shallowRef<{ from: Date; to: Date } | null>(null)

function emptyForm(date = '', time = '09:00'): FormValues {
  return { date, time, durationMinutes: 120, clientName: '', clientPhone: '' }
}

function localDateKey(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${String(d.getFullYear())}-${month}-${day}`
}

const events = computed<EventInput[]>(() =>
  store.items.map((a) => ({
    id: a.id,
    title: `${formatSpTime(a.startsAt)} ${a.clientName}`,
    start: spIsoLocal(a.startsAt),
    end: spIsoLocal(a.endsAt),
    extendedProps: { appointment: a },
  })),
)

function onDatesSet(arg: DatesSetArg): void {
  visibleRange.value = { from: arg.start, to: arg.end }
  calendarTitle.value = arg.view.title
  currentView.value = arg.view.type as typeof currentView.value
  void store.load(arg.start, arg.end).catch(() => undefined)
}

function openCreateForDay(dayKey: string, time = '09:00'): void {
  formInitial.value = emptyForm(dayKey, time)
  formError.value = null
  needsPastConfirm.value = false
  pendingPayload.value = null
  modal.value = { mode: 'create' }
}

function openCreate(date: Date, time = '09:00'): void {
  openCreateForDay(localDateKey(date), time)
}

function onDateSelect(sel: DateSelectArg): void {
  calendarRef.value?.getApi().unselect()
  // seleção em slot: data e hora no relógio de São Paulo, para não deslocar o dia
  openCreateForDay(formatSpDate(sel.start.toISOString()), formatSpTime(sel.start.toISOString()))
}

function onDateClick(info: { dateStr: string; allDay: boolean }): void {
  if (!info.allDay) return
  // dateStr já é o dia civil do calendário (America/Sao_Paulo); converter info.date voltaria um dia
  openCreateForDay(info.dateStr)
}

function onEventClick(arg: EventClickArg): void {
  const item = arg.event.extendedProps['appointment'] as Appointment | undefined
  if (item) modal.value = { mode: 'detail', item }
}

function toInterval(payload: AppointmentPayload): Interval {
  const startsAt = spWallClockToUtc(payload.date, payload.time)
  return { startsAt, endsAt: new Date(startsAt.getTime() + payload.durationMinutes * 60_000) }
}

function localConflict(payload: AppointmentPayload, excludeId?: string): Appointment | undefined {
  const candidate = { ...toInterval(payload), id: excludeId }
  const existing = store.items.map((a) => ({
    id: a.id,
    startsAt: new Date(a.startsAt),
    endsAt: new Date(a.endsAt),
    item: a,
  }))
  return findConflict(candidate, existing)?.item
}

async function save(payload: AppointmentPayload, confirmPast: boolean): Promise<void> {
  const editingId = modal.value?.mode === 'edit' ? modal.value.item.id : undefined
  const conflict = localConflict(payload, editingId)
  if (conflict) {
    formError.value = `Conflito com o agendamento de ${conflict.clientName} (${formatSpTime(conflict.startsAt)} às ${formatSpTime(conflict.endsAt)})`
    return
  }

  submitting.value = true
  formError.value = null
  try {
    const body: AppointmentPayload = { ...payload, confirmPastDate: confirmPast }
    if (editingId) await store.update(editingId, body)
    else await store.create(body)
    modal.value = null
  } catch (err) {
    if (err instanceof ApiError && err.code === 'PAST_DATE') {
      pendingPayload.value = payload
      needsPastConfirm.value = true
      formError.value = 'Esta data já passou. Confirme abaixo para registrar.'
    } else if (err instanceof ApiError && err.status === 401) {
      markSession(false)
      await router.replace({ name: 'login', query: { redirect: '/agenda' } })
    } else {
      formError.value = err instanceof Error ? err.message : 'Não foi possível salvar.'
    }
  } finally {
    submitting.value = false
  }
}

function onFormSubmit(payload: AppointmentPayload): void {
  const isPast = toInterval(payload).startsAt.getTime() < Date.now()
  if (isPast && !needsPastConfirm.value && (modal.value?.mode === 'create' || movedToPast(payload))) {
    pendingPayload.value = payload
    needsPastConfirm.value = true
    formError.value = 'Esta data já passou. Confirme abaixo para registrar.'
    return
  }
  void save(payload, needsPastConfirm.value)
}

function movedToPast(payload: AppointmentPayload): boolean {
  if (modal.value?.mode !== 'edit') return false
  const original = new Date(modal.value.item.startsAt).getTime()
  return toInterval(payload).startsAt.getTime() !== original
}

function startEdit(item: Appointment): void {
  formInitial.value = {
    date: formatSpDate(item.startsAt),
    time: formatSpTime(item.startsAt),
    durationMinutes: item.durationMinutes,
    clientName: item.clientName,
    clientPhone: item.clientPhone,
  }
  formError.value = null
  needsPastConfirm.value = false
  pendingPayload.value = null
  modal.value = { mode: 'edit', item }
}

async function onDelete(item: Appointment): Promise<void> {
  deleting.value = true
  try {
    await store.remove(item.id)
    modal.value = null
    confirmDelete.value = false
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      markSession(false)
      await router.replace({ name: 'login', query: { redirect: '/agenda' } })
      return
    }
    formError.value = err instanceof Error ? err.message : 'Não foi possível excluir.'
  } finally {
    deleting.value = false
  }
}

async function onLogout(): Promise<void> {
  try {
    await logout()
  } finally {
    markSession(false)
    await router.replace('/login')
  }
}

const options = computed<CalendarOptions>(() => ({
  events: events.value,
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'timeGridWeek',
  locale: ptBrLocale,
  firstDay: 0,
  timeZone: 'America/Sao_Paulo',
  headerToolbar: false,
  selectable: true,
  selectMirror: true,
  unselectAuto: true,
  dayMaxEvents: true,
  nowIndicator: true,
  allDaySlot: false,
  slotDuration: '00:30:00',
  slotLabelInterval: '01:00',
  slotMinTime: '07:00:00',
  slotMaxTime: '24:00:00',
  height: 'auto',
  select: onDateSelect,
  dateClick: onDateClick,
  eventClick: onEventClick,
  datesSet: onDatesSet,
  eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
  slotLabelFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
}))

const detailWhatsapp = computed(() =>
  modal.value?.mode === 'detail' ? whatsappLink(modal.value.item.clientPhone) : '',
)

</script>

<template>
  <div class="min-h-dvh bg-creme">
    <header class="border-b border-petroleo/15 bg-white/60 backdrop-blur-sm">
      <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <p class="font-pirata text-3xl leading-none text-petroleo">
          Jubstattoo <span class="font-sans text-sm text-tinta/70">· agenda</span>
        </p>
        <button
          type="button"
          class="min-h-11 rounded-lg px-3 font-semibold text-petroleo underline-offset-4 hover:underline"
          @click="onLogout"
        >
          Sair
        </button>
      </div>
    </header>

    <div class="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[320px_1fr]">
      <aside class="flex flex-col gap-4">
        <MiniCalendar
          :current="focusDate"
          :counts="dayCounts"
          @select="jumpTo"
        />

        <section
          aria-labelledby="resumo-titulo"
          class="rounded-2xl border-2 border-petroleo bg-creme p-4 shadow-[6px_6px_0_var(--color-mostarda)]"
        >
          <h2
            id="resumo-titulo"
            class="mb-3 font-serif text-lg font-semibold text-petroleo"
          >
            Neste período
          </h2>
          <dl class="grid grid-cols-2 gap-3 text-sm">
            <dt class="text-tinta/70">
              Atendimentos
            </dt>
            <dd class="text-right font-semibold">
              {{ periodTotals.count }}
            </dd>
            <dt class="text-tinta/70">
              Horas marcadas
            </dt>
            <dd class="text-right font-semibold">
              {{ periodTotals.hours }}h{{ String(periodTotals.mins).padStart(2, '0') }}
            </dd>
          </dl>
        </section>

        <section
          aria-labelledby="proximos-titulo"
          class="rounded-2xl border-2 border-petroleo bg-creme p-4 shadow-[6px_6px_0_var(--color-mostarda)]"
        >
          <h2
            id="proximos-titulo"
            class="mb-3 font-serif text-lg font-semibold text-petroleo"
          >
            Próximos
          </h2>
          <p
            v-if="upcoming.length === 0"
            class="text-sm text-tinta/70"
          >
            Nenhum atendimento futuro neste período.
          </p>
          <ul
            v-else
            class="flex flex-col gap-2"
          >
            <li
              v-for="a in upcoming"
              :key="a.id"
            >
              <button
                type="button"
                class="flex min-h-11 w-full items-center gap-3 rounded-lg border-l-4 border-petroleo bg-claro/40 px-3 py-2 text-left hover:bg-claro"
                @click="modal = { mode: 'detail', item: a }"
              >
                <span class="flex-1 truncate font-semibold text-tinta">{{ a.clientName }}</span>
                <span class="shrink-0 text-sm text-tinta/80">{{ formatSpTime(a.startsAt) }}</span>
              </button>
            </li>
          </ul>
        </section>
      </aside>

      <section class="flex min-w-0 flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <button
              type="button"
              aria-label="Anterior"
              class="flex size-11 items-center justify-center rounded-lg text-petroleo hover:bg-claro"
              @click="goPrev"
            >
              &lsaquo;
            </button>
            <button
              type="button"
              aria-label="Próximo"
              class="flex size-11 items-center justify-center rounded-lg text-petroleo hover:bg-claro"
              @click="goNext"
            >
              &rsaquo;
            </button>
            <h1 class="font-serif text-2xl font-semibold text-petroleo">
              {{ calendarTitle }}
            </h1>
            <button
              type="button"
              class="min-h-11 rounded-full border border-petroleo/30 bg-white/60 px-4 text-sm font-semibold text-petroleo hover:bg-claro"
              @click="goToday"
            >
              Hoje
            </button>
          </div>

          <div class="flex items-center gap-2">
            <div
              role="group"
              aria-label="Visualização"
              class="flex rounded-full border border-petroleo/30 bg-white/60 p-1"
            >
              <button
                v-for="v in [
                  { id: 'dayGridMonth', label: 'Mês' },
                  { id: 'timeGridWeek', label: 'Semana' },
                  { id: 'timeGridDay', label: 'Dia' },
                ] as const"
                :key="v.id"
                type="button"
                :aria-pressed="currentView === v.id"
                class="min-h-9 rounded-full px-3 text-sm font-semibold"
                :class="currentView === v.id ? 'bg-petroleo text-creme' : 'text-petroleo hover:bg-claro'"
                @click="changeView(v.id)"
              >
                {{ v.label }}
              </button>
            </div>
            <button
              type="button"
              class="min-h-11 rounded-full bg-mostarda px-5 font-semibold text-tinta shadow-[3px_3px_0_var(--color-petroleo)] hover:bg-claro"
              @click="openCreate(new Date())"
            >
              + Novo agendamento
            </button>
          </div>
        </div>

        <p
          v-if="store.error"
          role="alert"
          class="rounded-lg bg-claro px-4 py-3 text-sm font-medium"
        >
          {{ store.error }}
          <button
            type="button"
            class="ml-2 min-h-11 font-semibold underline"
            @click="store.reload()"
          >
            Tentar de novo
          </button>
        </p>
        <p
          v-if="store.loading"
          class="text-sm text-tinta/70"
          aria-live="polite"
        >
          Carregando agenda…
        </p>
        <p
          v-else-if="!store.error && store.items.length === 0"
          class="text-sm text-tinta/70"
        >
          Nenhum agendamento neste período. Clique em um dia para criar.
        </p>

        <FullCalendar
          ref="calendarRef"
          :options="options"
          class="agenda-fc rounded-2xl border-2 border-petroleo bg-creme p-2 shadow-[6px_6px_0_var(--color-mostarda)] sm:p-4"
        />
      </section>
    </div>

    <ModalDialog
      :open="modal?.mode === 'create' || modal?.mode === 'edit'"
      :title="modal?.mode === 'edit' ? 'Editar agendamento' : 'Novo agendamento'"
      @close="modal = null"
    >
      <AppointmentForm
        :initial="formInitial"
        :submit-label="modal?.mode === 'edit' ? 'Salvar alterações' : 'Agendar'"
        :submitting="submitting"
        :server-error="formError"
        :requires-past-confirm="needsPastConfirm"
        @submit="onFormSubmit"
        @cancel="modal = null"
      />
    </ModalDialog>

    <ModalDialog
      :open="modal?.mode === 'detail'"
      :title="modal?.mode === 'detail' ? modal.item.clientName : ''"
      @close="modal = null"
    >
      <div
        v-if="modal?.mode === 'detail'"
        class="flex flex-col gap-4"
      >
        <dl class="grid grid-cols-2 gap-3 text-sm">
          <dt class="font-semibold">
            Início
          </dt>
          <dd>{{ formatSpTime(modal.item.startsAt) }}</dd>
          <dt class="font-semibold">
            Término
          </dt>
          <dd>{{ formatSpTime(modal.item.endsAt) }}</dd>
          <dt class="font-semibold">
            Duração
          </dt>
          <dd>{{ formatDuration(modal.item.durationMinutes) }}</dd>
          <dt class="font-semibold">
            Telefone
          </dt>
          <dd>{{ modal.item.clientPhone }}</dd>
        </dl>

        <div class="flex flex-col gap-3">
          <a
            :href="detailWhatsapp"
            target="_blank"
            rel="noopener noreferrer"
            class="flex min-h-11 items-center justify-center rounded-lg bg-mostarda px-4 font-semibold text-tinta hover:bg-claro"
          >Chamar no WhatsApp</a>
          <button
            type="button"
            class="min-h-11 rounded-lg border border-petroleo px-4 font-semibold text-petroleo hover:bg-claro/50"
            @click="startEdit(modal.item)"
          >
            Editar
          </button>
          <button
            v-if="!confirmDelete"
            type="button"
            class="min-h-11 rounded-lg px-4 font-semibold text-red-800 hover:bg-red-50"
            @click="confirmDelete = true"
          >
            Excluir
          </button>
          <div
            v-else
            role="alertdialog"
            aria-label="Confirmar exclusão"
            class="flex flex-col gap-2 rounded-lg border border-red-800/40 p-3"
          >
            <p class="text-sm">
              Excluir este agendamento? Essa ação não pode ser desfeita.
            </p>
            <div class="flex gap-2">
              <button
                type="button"
                class="min-h-11 flex-1 rounded-lg border border-petroleo"
                @click="confirmDelete = false"
              >
                Cancelar
              </button>
              <button
                type="button"
                :disabled="deleting"
                class="min-h-11 flex-1 rounded-lg bg-red-800 font-semibold text-creme disabled:opacity-60"
                @click="onDelete(modal.item)"
              >
                {{ deleting ? 'Excluindo…' : 'Sim, excluir' }}
              </button>
            </div>
          </div>
          <p
            v-if="formError"
            role="alert"
            class="text-sm text-red-800"
          >
            {{ formError }}
          </p>
        </div>
      </div>
    </ModalDialog>
  </div>
</template>
