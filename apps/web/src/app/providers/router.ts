import { createRouter, createWebHistory } from 'vue-router'
import { pinia } from './pinia'
import { useSessionStore } from '@/entities/session'
import { AppealCardPage, AppealFormPage } from '@/pages/appeals'
import { HomePage } from '@/pages/home'
import { LoginPage } from '@/pages/login'
import { RegisterPage } from '@/pages/register'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginPage },
    { path: '/register', component: RegisterPage },
    { path: '/', component: HomePage, meta: { requiresAuth: true } },
    { path: '/appeals/new', component: AppealFormPage, meta: { requiresAuth: true } },
    { path: '/appeals/:id', component: AppealCardPage, meta: { requiresAuth: true } },
  ],
})

router.beforeEach(async (to) => {
  const session = useSessionStore(pinia)
  if (!session.token) session.hydrate()

  if (to.meta.requiresAuth && !session.token) return '/login'
  if ((to.path === '/login' || to.path === '/register') && session.token) return '/'

  if (to.meta.requiresAuth && !session.user) {
    try {
      await session.fetchMe()
    } catch {
      return '/login'
    }
  }
})
