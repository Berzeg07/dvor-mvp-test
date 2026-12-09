import { describe, expect, it } from 'vitest'
import { registerFieldErrors, registerServerField } from './register-field-errors'

describe('registerFieldErrors', () => {
  it('marks every empty field', () => {
    expect(
      registerFieldErrors({
        displayName: '',
        email: '',
        password: '',
        inviteCode: '',
      }),
    ).toEqual({
      displayName: 'Имя от 2 до 80 символов',
      email: 'Укажите корректную почту',
      password: 'Пароль от 8 символов',
      inviteCode: 'Укажите код приглашения',
    })
  })

  it('accepts a complete form', () => {
    expect(
      registerFieldErrors({
        displayName: 'Анна',
        email: 'anna@dvor.local',
        password: 'resident12',
        inviteCode: 'UGUDNYM5',
      }),
    ).toEqual({})
  })

  it('points a taken email and a bad invite at their fields', () => {
    expect(registerServerField('EMAIL_TAKEN')).toBe('email')
    expect(registerServerField('INVITE_INVALID')).toBe('inviteCode')
    expect(registerServerField('VALIDATION_ERROR')).toBeNull()
  })
})
