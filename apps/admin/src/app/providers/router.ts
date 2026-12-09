import { createRouter, createWebHistory } from 'vue-router'
import { pinia } from './pinia'
import { useSessionStore } from '@/entities/session'
import { AccessPage } from '@/pages/access'
import { AppealCardPage, AppealsInboxPage } from '@/pages/appeals'
import { CommunitiesPage, CommunityCardPage } from '@/pages/communities'
import { AdminHomePage } from '@/pages/home'
import { LoginPage } from '@/pages/login'
import { AdminLayout } from '@/widgets/admin-layout'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: LoginPage },
    {
      path: '/',
      component: AdminLayout,
      meta: { requiresAuth: true },
      children: [
        { path: '', component: AdminHomePage },
        { path: 'access', component: AccessPage },
        { path: 'communities', component: CommunitiesPage },
        { path: 'communities/:id', component: CommunityCardPage },
        { path: 'appeals', component: AppealsInboxPage },
        { path: 'appeals/:id', component: AppealCardPage },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const session = useSessionStore(pinia)
  if (!session.token) session.hydrate()

  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth)
  if (requiresAuth && !session.token) return '/login'
  if (to.path === '/login' && session.token) return '/'

  if (requiresAuth && !session.user) {
    try {
      await session.fetchMe()
    } catch {
      return '/login'
    }
  }

  if (requiresAuth && session.user?.role === 'user') {
    await session.logout()
    return '/login'
  }
})
