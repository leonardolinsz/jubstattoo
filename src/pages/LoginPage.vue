<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { loginSchema } from '@/lib/schemas'
import { ApiError, login } from '@/lib/appointmentApi'
import { markSession } from '@/router'

const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const error = ref<string | null>(null)
const submitting = ref(false)

async function onSubmit(): Promise<void> {
  error.value = null
  const parsed = loginSchema.safeParse({ email: email.value, password: password.value })
  if (!parsed.success) {
    error.value = 'Credenciais inválidas'
    return
  }
  submitting.value = true
  try {
    await login(parsed.data.email, parsed.data.password)
    markSession(true)
    const redirect = typeof route.query['redirect'] === 'string' ? route.query['redirect'] : '/agenda'
    await router.replace(redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/agenda')
  } catch (err) {
    if (err instanceof ApiError && err.status !== 401) error.value = err.message
    else error.value = 'Credenciais inválidas'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="flex min-h-dvh items-center justify-center px-4 py-10">
    <div class="w-full max-w-sm rounded-2xl border-2 border-petroleo bg-creme p-6 shadow-[6px_6px_0_var(--color-mostarda)] sm:p-8">
      <p class="text-center font-pirata text-4xl text-petroleo">
        Jubstattoo
      </p>
      <h1 class="mt-1 text-center font-serif text-2xl font-bold text-petroleo">
        Entrar
      </h1>

      <form
        class="mt-6 flex flex-col gap-4"
        novalidate
        @submit.prevent="onSubmit"
      >
        <div class="flex flex-col gap-1.5">
          <label
            for="email"
            class="text-sm font-semibold"
          >E-mail</label>
          <input
            id="email"
            v-model="email"
            type="email"
            autocomplete="username"
            required
            class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 py-2 text-base text-tinta focus:border-petroleo"
          >
        </div>
        <div class="flex flex-col gap-1.5">
          <label
            for="password"
            class="text-sm font-semibold"
          >Senha</label>
          <input
            id="password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            class="min-h-11 rounded-lg border border-petroleo/40 bg-white/60 px-3 py-2 text-base text-tinta focus:border-petroleo"
          >
        </div>

        <p
          v-if="error"
          role="alert"
          class="rounded-lg bg-claro px-3 py-2 text-sm font-medium text-tinta"
        >
          {{ error }}
        </p>

        <button
          type="submit"
          :disabled="submitting"
          class="min-h-11 rounded-lg bg-petroleo px-4 py-3 font-semibold text-creme hover:bg-[#1C3D63] disabled:opacity-60"
        >
          {{ submitting ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>

      <RouterLink
        to="/"
        class="mt-6 block min-h-11 text-center text-sm text-petroleo underline-offset-4 hover:underline"
      >
        Voltar ao site
      </RouterLink>
    </div>
  </main>
</template>
