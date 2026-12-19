<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { appointmentInputSchema, MAX_DURATION, MIN_DURATION, type AppointmentPayload } from '@/lib/schemas'
import { formatPhone } from '@/lib/phone'
import type { FormValues } from '@/lib/agendaForm'

const props = defineProps<{
  initial: FormValues
  submitLabel: string
  submitting: boolean
  serverError: string | null
  requiresPastConfirm?: boolean
}>()

const emit = defineEmits<{
  submit: [payload: AppointmentPayload]
  cancel: []
}>()

const form = ref<FormValues>({ ...props.initial })
const errors = ref<Partial<Record<keyof FormValues | 'confirmPastDate', string>>>({})
const pastConfirmed = ref(false)

watch(
  () => props.initial,
  (v) => {
    form.value = { ...v }
    errors.value = {}
    pastConfirmed.value = false
  },
)

const durationOptions = computed(() => {
  const out: { value: number; label: string }[] = []
  for (let m = MIN_DURATION; m <= MAX_DURATION; m += 30) {
    const h = Math.floor(m / 60)
    const min = m % 60
    const label = h === 0 ? `${String(min)} min` : min === 0 ? `${String(h)} h` : `${String(h)} h ${String(min)} min`
    out.push({ value: m, label })
  }
  return out
})

function onPhoneInput(e: Event): void {
  const input = e.target as HTMLInputElement
  form.value.clientPhone = formatPhone(input.value)
  input.value = form.value.clientPhone
}

function onSubmit(): void {
  errors.value = {}
  const parsed = appointmentInputSchema.safeParse({
    ...form.value,
    durationMinutes: form.value.durationMinutes,
    confirmPastDate: pastConfirmed.value,
  })
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string' && !(key in errors.value)) {
        errors.value = { ...errors.value, [key]: issue.message }
      }
    }
    return
  }
  emit('submit', parsed.data)
}

</script>

<template>
  <form
    class="flex flex-col gap-4"
    novalidate
    @submit.prevent="onSubmit"
  >
    <div class="grid grid-cols-2 gap-3">
      <div class="flex flex-col gap-1.5">
        <label
          for="ap-date"
          class="text-sm font-semibold"
        >Data</label>
        <input
          id="ap-date"
          v-model="form.date"
          type="date"
          required
          :aria-invalid="!!errors.date"
          aria-describedby="err-date"
          class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 text-base"
        >
        <p
          id="err-date"
          class="text-sm text-red-800"
          role="alert"
        >
          {{ errors.date }}
        </p>
      </div>
      <div class="flex flex-col gap-1.5">
        <label
          for="ap-time"
          class="text-sm font-semibold"
        >Hora de início</label>
        <input
          id="ap-time"
          v-model="form.time"
          type="time"
          step="1800"
          required
          :aria-invalid="!!errors.time"
          aria-describedby="err-time"
          class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 text-base"
        >
        <p
          id="err-time"
          class="text-sm text-red-800"
          role="alert"
        >
          {{ errors.time }}
        </p>
      </div>
    </div>

    <div class="flex flex-col gap-1.5">
      <label
        for="ap-duration"
        class="text-sm font-semibold"
      >Duração</label>
      <select
        id="ap-duration"
        v-model.number="form.durationMinutes"
        class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 text-base"
      >
        <option
          v-for="o in durationOptions"
          :key="o.value"
          :value="o.value"
        >
          {{ o.label }}
        </option>
      </select>
    </div>

    <div class="flex flex-col gap-1.5">
      <label
        for="ap-name"
        class="text-sm font-semibold"
      >Nome do cliente</label>
      <input
        id="ap-name"
        v-model="form.clientName"
        type="text"
        autocomplete="off"
        maxlength="100"
        required
        :aria-invalid="!!errors.clientName"
        aria-describedby="err-name"
        class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 text-base"
      >
      <p
        id="err-name"
        class="text-sm text-red-800"
        role="alert"
      >
        {{ errors.clientName }}
      </p>
    </div>

    <div class="flex flex-col gap-1.5">
      <label
        for="ap-phone"
        class="text-sm font-semibold"
      >Telefone / WhatsApp</label>
      <input
        id="ap-phone"
        :value="form.clientPhone"
        type="tel"
        inputmode="tel"
        autocomplete="off"
        placeholder="(11) 95289-9397"
        required
        :aria-invalid="!!errors.clientPhone"
        aria-describedby="err-phone"
        class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 text-base"
        @input="onPhoneInput"
      >
      <p
        id="err-phone"
        class="text-sm text-red-800"
        role="alert"
      >
        {{ errors.clientPhone }}
      </p>
    </div>

    <label
      v-if="requiresPastConfirm"
      class="flex min-h-11 items-start gap-3 rounded-lg bg-claro/60 p-3 text-sm"
    >
      <input
        v-model="pastConfirmed"
        type="checkbox"
        class="mt-1 h-5 w-5 accent-petroleo"
      >
      <span>Confirmo que quero registrar este atendimento em uma data que já passou.</span>
    </label>

    <p
      v-if="serverError"
      role="alert"
      class="rounded-lg bg-claro px-3 py-2 text-sm font-medium"
    >
      {{ serverError }}
    </p>

    <div class="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <button
        type="button"
        class="min-h-11 rounded-lg border border-petroleo px-4 py-3 font-semibold text-petroleo hover:bg-claro/50"
        @click="emit('cancel')"
      >
        Cancelar
      </button>
      <button
        type="submit"
        :disabled="submitting"
        class="min-h-11 rounded-lg bg-petroleo px-5 py-3 font-semibold text-creme hover:bg-[#1C3D63] disabled:opacity-60"
      >
        {{ submitting ? 'Salvando…' : submitLabel }}
      </button>
    </div>
  </form>
</template>
