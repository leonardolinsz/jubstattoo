<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
    <p class="font-pirata text-5xl text-petroleo">
      Página não encontrada
    </p>
    <RouterLink
      to="/"
      class="min-h-11 rounded-lg bg-petroleo px-5 py-3 font-semibold text-creme hover:bg-[#1C3D63]"
    >Voltar ao início</RouterLink>
  </main>
</template>
