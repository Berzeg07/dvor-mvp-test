import { describe, expect, it } from 'vitest'
import { adminAccessRedirect, adminMenuItems } from './admin-menu'

describe('adminMenuItems', () => {
  it('returns nothing before the profile is loaded', () => {
    expect(adminMenuItems(null)).toEqual([])
  })

  it('shows the configurator only to a superadmin', () => {
    const titles = adminMenuItems({
      canConfigureAccess: true,
      sections: [
        { section: 'communities', access: 'full' },
        { section: 'appeals', access: 'full' },
      ],
    }).map((item) => item.title)
    expect(titles).toEqual(['Обзор', 'Конфигуратор доступа', 'Сообщества', 'Обращения'])
  })

  it('shows communities for a manager and hides the configurator', () => {
    const titles = adminMenuItems({
      canConfigureAccess: false,
      sections: [{ section: 'communities', access: 'limited' }],
    }).map((item) => item.to)
    expect(titles).toEqual(['/', '/communities'])
  })

  it('shows appeals when the manager has that grant and no communities', () => {
    const titles = adminMenuItems({
      canConfigureAccess: false,
      sections: [{ section: 'appeals', access: 'full' }],
    }).map((item) => item.to)
    expect(titles).toEqual(['/', '/appeals'])
  })
})

describe('adminAccessRedirect', () => {
  const appealsOnly = {
    canConfigureAccess: false,
    sections: [{ section: 'appeals' as const, access: 'full' as const }],
  }

  it('sends a closed section to the overview', () => {
    expect(adminAccessRedirect('/communities', appealsOnly)).toBe('/')
    expect(adminAccessRedirect('/access', appealsOnly)).toBe('/')
    expect(adminAccessRedirect('/appeals/11111111-2222-4333-8444-555555555555', appealsOnly)).toBeNull()
  })

  it('leaves an open section in place', () => {
    expect(
      adminAccessRedirect('/communities', {
        canConfigureAccess: false,
        sections: [{ section: 'communities', access: 'limited' }],
      }),
    ).toBeNull()
  })
})
