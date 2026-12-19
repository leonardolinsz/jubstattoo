<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { Work } from '@/content'

const props = defineProps<{ items: readonly Work[]; index: number | null }>()
const emit = defineEmits<{ close: []; 'update:index': [number] }>()

const dialog = ref<HTMLElement | null>(null)
const current = computed(() => (props.index === null ? null : props.items[props.index] ?? null))
const open = computed(() => props.index !== null)

function go(delta: number): void {
  if (props.index === null || props.items.length === 0) return
  const next = (props.index + delta + props.items.length) % props.items.length
  emit('update:index', next)
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') emit('close')
  else if (e.key === 'ArrowRight') go(1)
  else if (e.key === 'ArrowLeft') go(-1)
  else if (e.key === 'Tab') {
    e.preventDefault()
    dialog.value?.querySelector<HTMLElement>('button')?.focus()
  }
}

watch(open, async (isOpen) => {
  if (isOpen) {
    document.addEventListener('keydown', onKeydown)
    document.body.style.overflow = 'hidden'
    await nextTick()
    dialog.value?.querySelector<HTMLElement>('button')?.focus()
  } else {
    document.removeEventListener('keydown', onKeydown)
    document.body.style.overflow = ''
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && current"
      ref="dialog"
      role="dialog"
      aria-modal="true"
      aria-label="Visualizar trabalho"
      class="fixed inset-0 z-50 flex items-center justify-center bg-tinta/85 p-4"
      @click.self="emit('close')"
    >
      <button
        type="button"
        class="absolute right-4 top-4 min-h-11 min-w-11 rounded-full bg-creme text-2xl text-tinta"
        aria-label="Fechar"
        @click="emit('close')"
      >
        &times;
      </button>
      <button
        type="button"
        class="absolute left-2 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-creme px-3 text-2xl text-tinta sm:left-6"
        aria-label="Trabalho anterior"
        @click="go(-1)"
      >
        &lsaquo;
      </button>
      <img
        :key="current.src"
        :src="current.src"
        :alt="current.alt"
        class="max-h-[85vh] max-w-full rounded-lg object-contain shadow-2xl"
      >
      <button
        type="button"
        class="absolute right-2 top-1/2 min-h-11 min-w-11 -translate-y-1/2 rounded-full bg-creme px-3 text-2xl text-tinta sm:right-6"
        aria-label="Próximo trabalho"
        @click="go(1)"
      >
        &rsaquo;
      </button>
    </div>
  </Teleport>
</template>
