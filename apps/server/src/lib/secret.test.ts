import { describe, expect, it } from 'vitest'
import { createInviteCode, createPassword } from './secret.js'

describe('secrets', () => {
  it('builds an invite code from the unambiguous alphabet', () => {
    const code = createInviteCode()
    expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/)
  })

  it('builds a password long enough for the login schema', () => {
    const password = createPassword()
    expect(password).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789]{12}$/)
  })
})
