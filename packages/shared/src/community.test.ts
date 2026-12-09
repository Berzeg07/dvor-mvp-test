import { describe, expect, it } from 'vitest'
import { CreateCommunitySchema, InviteSchema, UpdateCommunitySchema } from './community.js'

describe('community schemas', () => {
  it('trims the name and address', () => {
    const parsed = CreateCommunitySchema.parse({
      name: '  ЖК Северный  ',
      address: '  ул. Лесная, 12  ',
    })
    expect(parsed.name).toBe('ЖК Северный')
  })

  it('rejects a manager change without a uuid and keeps the field optional', () => {
    expect(UpdateCommunitySchema.parse({ name: 'Дом', address: 'ул. Лесная, 12' }).managerId).toBeUndefined()
    expect(() =>
      UpdateCommunitySchema.parse({ name: 'Дом', address: 'ул. Лесная, 12', managerId: 'игорь' }),
    ).toThrow()
  })

  it('rejects a short address', () => {
    expect(() => CreateCommunitySchema.parse({ name: 'Дом', address: 'дом' })).toThrow()
  })

  it('requires an eight-character invite code and a url', () => {
    const invite = InviteSchema.parse({
      code: 'K7NQ4P2M',
      expiresAt: '2026-12-23T09:00:00.000Z',
      url: 'http://localhost:5382/register?code=K7NQ4P2M',
    })
    expect(invite.code).toBe('K7NQ4P2M')
    expect(() =>
      InviteSchema.parse({
        code: 'SHORT',
        expiresAt: '2026-12-23T09:00:00.000Z',
        url: 'not-a-url',
      }),
    ).toThrow()
  })
})
