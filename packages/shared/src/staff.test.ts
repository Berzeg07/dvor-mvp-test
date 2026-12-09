import { describe, expect, it } from 'vitest'
import { CreateManagerSchema, StaffMeSchema, UpdateManagerSchema, sectionLabel } from './staff.js'

describe('staff schemas', () => {
  it('accepts a manager with a communities grant', () => {
    const parsed = CreateManagerSchema.parse({
      email: 'igor@dvor.local',
      displayName: 'Игорь',
      sections: [{ section: 'communities', access: 'full' }],
    })
    expect(parsed.email).toBe('igor@dvor.local')
  })

  it('rejects an unknown section', () => {
    expect(() =>
      CreateManagerSchema.parse({
        email: 'igor@dvor.local',
        displayName: 'Игорь',
        sections: [{ section: 'billing', access: 'full' }],
      }),
    ).toThrow()
  })

  it('formats a section label', () => {
    expect(sectionLabel('communities', 'limited')).toBe('Сообщества (огранич.)')
    expect(sectionLabel('appeals', 'full')).toBe('Обращения (полный)')
  })

  it('rejects a short display name on update', () => {
    expect(() =>
      UpdateManagerSchema.parse({
        displayName: 'А',
        isActive: true,
        sections: [],
      }),
    ).toThrow()
  })

  it('accepts the superadmin profile', () => {
    const profile = StaffMeSchema.parse({
      canConfigureAccess: true,
      sections: [
        { section: 'communities', access: 'full' },
        { section: 'appeals', access: 'full' },
      ],
    })
    expect(profile.canConfigureAccess).toBe(true)
  })
})
