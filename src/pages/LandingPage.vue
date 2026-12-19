<script setup lang="ts">
import { computed, ref } from 'vue'
import { ABOUT, CARE_TIPS, SITE, works } from '@/content'
import SiteHeader from '@/components/landing/SiteHeader.vue'
import WhatsappFab from '@/components/landing/WhatsappFab.vue'
import Lightbox from '@/components/landing/Lightbox.vue'
import Ornaments from '@/components/botanical/Ornaments.vue'
import Divider from '@/components/botanical/Divider.vue'

const lightboxIndex = ref<number | null>(null)
const year = computed(() => new Date().getFullYear())
const aboutFailed = ref(false)
const secondPortraitFailed = ref(false)
const SECOND_PORTRAIT = '/images/about-2.jpg'
</script>

<template>
  <div
    id="topo"
    class="relative z-10 min-h-dvh"
  >
    <SiteHeader />

    <main>
      <section
        class="relative overflow-hidden px-4 pb-12 pt-10 sm:pb-16 sm:pt-16"
        aria-labelledby="hero-titulo"
      >
        <div class="pointer-events-none absolute -left-10 top-6 hidden opacity-90 md:block">
          <Ornaments
            name="ramo-c"
            :size="260"
            :rotate="-12"
          />
        </div>
        <div class="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-[1fr_1.1fr]">
          <div class="order-2 text-center md:order-1 md:text-left">
            <p
              class="font-pirata text-5xl leading-tight text-petroleo sm:text-6xl"
              aria-hidden="true"
            >
              Jubstattoo
            </p>
            <h1
              id="hero-titulo"
              class="mt-2 font-serif text-4xl font-bold text-petroleo sm:text-5xl"
            >
              Julia Camillo
            </h1>
          </div>
          <div class="order-1 relative mx-auto w-full max-w-sm md:order-2">
            <div class="pointer-events-none absolute -right-6 -top-6 hidden sm:block">
              <Ornaments
                name="rosa"
                :size="150"
                :rotate="14"
              />
            </div>
            <div
              class="aspect-[4/5] w-full overflow-hidden rounded-2xl border-2 border-petroleo bg-creme shadow-[6px_6px_0_var(--color-mostarda)]"
              role="img"
              aria-label="Retrato de Julia Camillo (imagem a ser adicionada)"
            >
              <img
                v-if="!aboutFailed"
                :src="ABOUT.image"
                alt="Julia Camillo"
                class="h-full w-full object-cover"
                loading="eager"
                fetchpriority="high"
                @error="aboutFailed = true"
              >
              <div
                v-else
                class="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-petroleo/70"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="48"
                  height="48"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                >
                  <rect
                    x="3"
                    y="4"
                    width="18"
                    height="16"
                    rx="2"
                  />
                  <circle
                    cx="9"
                    cy="10"
                    r="2"
                  />
                  <path d="M21 16l-5-5-8 8" />
                </svg>
                <span class="text-sm">Retrato em breve</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="quem-sou-eu"
        class="scroll-mt-20 px-4 py-14 sm:py-20"
        aria-labelledby="quem-titulo"
      >
        <div class="relative mx-auto grid max-w-5xl items-start gap-8 md:grid-cols-[1fr_1.2fr]">
          <div class="pointer-events-none absolute -right-4 -top-10 hidden lg:block">
            <Ornaments
              name="folha"
              :size="90"
              :rotate="20"
            />
          </div>
          <div class="mx-auto w-full max-w-xs">
            <div
              class="aspect-[4/5] overflow-hidden rounded-2xl border-2 border-petroleo bg-creme"
              role="img"
              aria-label="Retrato da artista"
            >
              <img
                v-if="!secondPortraitFailed"
                :src="SECOND_PORTRAIT"
                alt="Retrato de Julia Camillo"
                class="h-full w-full object-cover"
                loading="lazy"
                @error="secondPortraitFailed = true"
              >
            </div>
          </div>
          <div>
            <h2
              id="quem-titulo"
              class="font-serif text-3xl font-bold text-petroleo sm:text-4xl"
            >
              Quem sou eu
            </h2>
            <p class="mt-4 text-base leading-relaxed text-tinta">
              {{ ABOUT.bio }}
            </p>
          </div>
        </div>
      </section>

      <Divider />

      <section
        id="trabalhos"
        class="scroll-mt-20 px-4 py-14 sm:py-20"
        aria-labelledby="trabalhos-titulo"
      >
        <div class="mx-auto max-w-6xl">
          <h2
            id="trabalhos-titulo"
            class="font-serif text-3xl font-bold text-petroleo sm:text-4xl"
          >
            Trabalhos
          </h2>
          <ul class="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            <li
              v-for="(work, i) in works"
              :key="work.src"
            >
              <button
                type="button"
                class="group block aspect-square w-full overflow-hidden rounded-xl border-2 border-petroleo bg-creme focus-visible:outline-offset-4"
                :aria-label="`Ampliar: ${work.alt}`"
                @click="lightboxIndex = i"
              >
                <img
                  :src="work.src"
                  :alt="work.alt"
                  loading="lazy"
                  decoding="async"
                  class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                >
              </button>
            </li>
          </ul>
        </div>
        <Lightbox
          :items="works"
          :index="lightboxIndex"
          @close="lightboxIndex = null"
          @update:index="lightboxIndex = $event"
        />
      </section>

      <Divider />

      <section
        id="cuidados"
        class="scroll-mt-20 px-4 py-14 sm:py-20"
        aria-labelledby="cuidados-titulo"
      >
        <div class="relative mx-auto max-w-4xl">
          <div class="pointer-events-none absolute -right-6 -top-8 hidden sm:block">
            <Ornaments
              name="ramo-c"
              :size="200"
            />
          </div>
          <h2
            id="cuidados-titulo"
            class="font-serif text-3xl font-bold text-petroleo sm:text-4xl"
          >
            Cuidados pós-tattoo
          </h2>
          <p class="mt-3 text-sm text-tinta/80">
            Siga estas orientações para a cicatrização correta.
          </p>
          <ul class="mt-8 grid gap-3 sm:grid-cols-2">
            <li
              v-for="tip in CARE_TIPS"
              :key="tip"
              class="flex gap-3 rounded-xl border border-petroleo/20 bg-creme/80 p-4 shadow-sm"
            >
              <Ornaments
                name="folha"
                :size="20"
                class="mt-1 shrink-0 text-petroleo"
                aria-hidden="true"
              />
              <span class="text-[0.95rem] leading-snug">{{ tip.charAt(0).toUpperCase() + tip.slice(1) }}</span>
            </li>
          </ul>
        </div>
      </section>
    </main>

    <footer class="relative mt-8 bg-petroleo px-4 py-10 text-creme">
      <div class="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
        <p class="font-pirata text-2xl text-claro">
          Julia Camillo
        </p>
        <a
          :href="SITE.instagram"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-11 items-center px-2 font-medium text-claro underline-offset-4 hover:underline"
        >{{ SITE.handle }} no Instagram</a>
        <p class="text-sm text-creme/80">
          &copy; {{ year }} Julia Camillo
        </p>
      </div>
    </footer>

    <WhatsappFab />
  </div>
</template>
