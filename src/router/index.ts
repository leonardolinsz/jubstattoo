import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { fetchMe } from '@/lib/appointmentApi'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'landing', component: () => import('@/pages/LandingPage.vue') },
  { path: '/login', name: 'login', component: () => import('@/pages/LoginPage.vue') },
  {
    path: '/agenda',
    name: 'agenda',
    component: () => import('@/pages/AgendaPage.vue'),
    meta: { requiresAuth: true },
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue') },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

// Guard só de UX: a proteção real é o cookie verificado em cada /api/appointments.
let sessionChecked = false
let sessionValid = false

export function markSession(valid: boolean): void {
  sessionChecked = true
  sessionValid = valid
}

router.beforeEach(async (to) => {
  if (!to.meta['requiresAuth']) return true
  if (!sessionChecked) {
    try {
      sessionValid = (await fetchMe()) !== null
    } catch {
      sessionValid = false
    }
    sessionChecked = true
  }
  return sessionValid ? true : { name: 'login', query: { redirect: to.fullPath } }
})

