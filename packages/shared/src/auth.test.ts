import { describe, expect, it } from 'vitest'
import { AuthLoginSchema, AuthRegisterSchema, AuthUserSchema, UserRoleSchema } from './auth.js'

describe('auth schemas', () => {
  it('accepts valid login', () => {
    const parsed = AuthLoginSchema.parse({
      email: 'admin@dvor.local',
      password: 'admin12345',
    })
    expect(parsed.email).toBe('admin@dvor.local')
  })

  it('requires an invite code on registration', () => {
    const parsed = AuthRegisterSchema.parse({
      email: 'anna@dvor.local',
      password: 'password12',
      displayName: '  Анна  ',
      inviteCode: ' k7nq4p2m ',
    })
    expect(parsed.displayName).toBe('Анна')
    expect(() =>
      AuthRegisterSchema.parse({
        email: 'anna@dvor.local',
        password: 'password12',
        displayName: 'Анна',
        inviteCode: ' ',
      }),
    ).toThrow()
  })

  it('rejects short password', () => {
    expect(() =>
      AuthLoginSchema.parse({
        email: 'admin@dvor.local',
        password: 'short',
      }),
    ).toThrow()
  })

  it('rejects an email without @', () => {
    expect(() =>
      AuthLoginSchema.parse({
        email: 'berezg86gmail.com',
        password: 'resident12',
      }),
    ).toThrow()
  })

  it('accepts roles', () => {
    expect(UserRoleSchema.parse('admin')).toBe('admin')
    expect(UserRoleSchema.parse('user')).toBe('user')
  })

  it('rejects an auth user without isActive', () => {
    expect(() =>
      AuthUserSchema.parse({
        id: '11111111-1111-1111-1111-111111111111',
        email: 'admin@dvor.local',
        displayName: 'Admin',
        role: 'admin',
      }),
    ).toThrow()
  })

  it('accepts auth user', () => {
    const user = AuthUserSchema.parse({
      id: '11111111-1111-1111-1111-111111111111',
      email: 'admin@dvor.local',
      displayName: 'Admin',
      role: 'admin',
      isActive: true,
    })
    expect(user.role).toBe('admin')
  })
})
