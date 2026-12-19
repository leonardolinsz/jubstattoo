<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{ current: Date; counts: Record<string, number> }>()
const emit = defineEmits<{ select: [date: Date] }>()

const focus = ref(new Date(props.current.getFullYear(), props.current.getMonth(), 1))
watch(
  () => props.current,
  (d) => {
    focus.value = new Date(d.getFullYear(), d.getMonth(), 1)
  },
)

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const monthLabel = computed(() =>
  focus.value.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
)

const cells = computed<Date[]>(() => {
  const first = focus.value
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay())
  return Array.from(
    { length: 42 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  )
})

function keyOf(d: Date): string {
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function sameDay(a: Date, b: Date): boolean {
  return keyOf(a) === keyOf(b)
}

// até 3 bolinhas; acima disso, 3 bolinhas + "+"
function dayCount(d: Date): number {
  return props.counts[keyOf(d)] ?? 0
}

function dotsFor(d: Date): { dots: number; more: boolean } {
  const n = dayCount(d)
  return { dots: Math.min(n, 3), more: n > 3 }
}

const today = new Date()

function shiftMonth(delta: number): void {
  focus.value = new Date(focus.value.getFullYear(), focus.value.getMonth() + delta, 1)
}
</script>

<template>
  <div class="rounded-2xl border-2 border-petroleo bg-creme p-4 shadow-[6px_6px_0_var(--color-mostarda)]">
    <div class="mb-3 flex items-center justify-between">
      <p class="font-serif text-lg font-semibold text-petroleo">
        {{ monthLabel }}
      </p>
      <div class="flex gap-1">
        <button
          type="button"
          aria-label="Mês anterior"
          class="flex size-11 items-center justify-center rounded-lg text-petroleo transition-colors duration-200 hover:bg-claro"
          @click="shiftMonth(-1)"
        >
          &lsaquo;
        </button>
        <button
          type="button"
          aria-label="Próximo mês"
          class="flex size-11 items-center justify-center rounded-lg text-petroleo transition-colors duration-200 hover:bg-claro"
          @click="shiftMonth(1)"
        >
          &rsaquo;
        </button>
      </div>
    </div>

    <div class="grid grid-cols-7 text-center text-xs font-semibold text-tinta/70">
      <span
        v-for="(w, i) in WEEKDAYS"
        :key="i"
        class="py-1"
      >{{ w }}</span>
    </div>

    <div class="grid grid-cols-7 gap-y-1 text-center text-sm">
      <button
        v-for="day in cells"
        :key="day.toISOString()"
        type="button"
        class="flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-lg transition-colors duration-200 hover:bg-claro"
        :class="[
          day.getMonth() !== focus.getMonth() ? 'text-tinta/35' : 'text-tinta',
          sameDay(day, today) ? 'font-bold ring-2 ring-mostarda' : '',
        ]"
        :aria-label="day.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) + (dayCount(day) ? `, ${dayCount(day)} atendimento(s)` : '')"
        :aria-current="sameDay(day, today) ? 'date' : undefined"
        @click="emit('select', day)"
      >
        <span>{{ day.getDate() }}</span>
        <span
          class="flex h-1.5 items-center gap-0.5"
          aria-hidden="true"
        >
          <span
            v-for="i in dotsFor(day).dots"
            :key="i"
            class="size-1.5 rounded-full bg-petroleo"
          />
          <span
            v-if="dotsFor(day).more"
            class="text-[10px] leading-none font-bold text-petroleo"
          >+</span>
        </span>
      </button>
    </div>
  </div>
</template>
