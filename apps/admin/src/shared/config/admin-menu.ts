import type { StaffMe } from '@dvor/shared'

export type AdminMenuItem = {
  title: string
  icon: string
  to: string
}

export function adminMenuItems(profile: StaffMe | null): AdminMenuItem[] {
  if (!profile) return []
  const items: AdminMenuItem[] = [
    { title: 'Обзор', icon: 'mdi-view-dashboard-outline', to: '/' },
  ]
  if (profile.canConfigureAccess) {
    items.push({
      title: 'Конфигуратор доступа',
      icon: 'mdi-shield-account-outline',
      to: '/access',
    })
  }
  if (profile.sections.some((grant) => grant.section === 'communities')) {
    items.push({
      title: 'Сообщества',
      icon: 'mdi-office-building-outline',
      to: '/communities',
    })
  }
  if (profile.sections.some((grant) => grant.section === 'appeals')) {
    items.push({
      title: 'Обращения',
      icon: 'mdi-message-text-outline',
      to: '/appeals',
    })
  }
  return items
}

export function adminAccessRedirect(path: string, profile: StaffMe): string | null {
  if (path === '/access' && !profile.canConfigureAccess) return '/'
  if (path.startsWith('/communities') && !profile.sections.some((grant) => grant.section === 'communities')) {
    return '/'
  }
  if (path.startsWith('/appeals') && !profile.sections.some((grant) => grant.section === 'appeals')) {
    return '/'
  }
  return null
}
