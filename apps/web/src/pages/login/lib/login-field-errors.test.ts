import { describe, expect, it } from 'vitest'
import { loginFieldErrors } from './login-field-errors'

describe('loginFieldErrors', () => {
  it('marks an empty form', () => {
    expect(loginFieldErrors({ email: '', password: '' })).toEqual({
      email: 'Укажите корректную почту',
      password: 'Пароль от 8 символов',
    })
  })

  it('rejects an email without @ and leaves a long enough password', () => {
    expect(loginFieldErrors({ email: 'berezg86gmail.com', password: 'resident12' })).toEqual({
      email: 'Укажите корректную почту',
    })
  })

  it('rejects a short password when the email is valid', () => {
    expect(loginFieldErrors({ email: 'anna@dvor.local', password: 'short' })).toEqual({
      password: 'Пароль от 8 символов',
    })
  })

  it('accepts a complete login', () => {
    expect(loginFieldErrors({ email: 'anna@dvor.local', password: 'resident12' })).toEqual({})
  })
})
