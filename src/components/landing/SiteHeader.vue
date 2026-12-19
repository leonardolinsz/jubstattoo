<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

const open = ref(false)
const links = [
  { href: '#quem-sou-eu', label: 'Quem sou eu' },
  { href: '#trabalhos', label: 'Trabalhos' },
  { href: '#cuidados', label: 'Cuidados' },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-claro/40 bg-petroleo text-creme">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
      <a
        href="#topo"
        class="font-pirata text-3xl leading-none text-claro"
      >Jubstattoo</a>

      <nav
        aria-label="Principal"
        class="hidden items-center gap-6 md:flex"
      >
        <a
          v-for="l in links"
          :key="l.href"
          :href="l.href"
          class="min-h-11 py-3 text-sm font-medium hover:text-claro"
        >{{ l.label }}</a>
        <RouterLink
          to="/login"
          class="min-h-11 py-3 text-sm text-creme/80 underline-offset-4 hover:text-claro hover:underline"
        >Entrar</RouterLink>
      </nav>

      <button
        type="button"
        class="min-h-11 min-w-11 rounded-lg px-3 md:hidden"
        :aria-expanded="open"
        aria-controls="menu-mobile"
        aria-label="Abrir menu"
        @click="open = !open"
      >
        <span
          class="block text-2xl leading-none"
          aria-hidden="true"
        >{{ open ? '×' : '☰' }}</span>
      </button>
    </div>

    <nav
      v-show="open"
      id="menu-mobile"
      aria-label="Principal mobile"
      class="border-t border-claro/30 px-4 pb-4 md:hidden"
    >
      <ul class="flex flex-col">
        <li
          v-for="l in links"
          :key="l.href"
        >
          <a
            :href="l.href"
            class="flex min-h-11 items-center py-2 hover:text-claro"
            @click="open = false"
          >{{
            l.label
          }}</a>
        </li>
        <li>
          <RouterLink
            to="/login"
            class="flex min-h-11 items-center py-2 hover:text-claro"
            @click="open = false"
          >Entrar</RouterLink>
        </li>
      </ul>
    </nav>
  </header>
</template>
