import { describe, expect, it } from 'vitest'
import { adminErrorText } from './admin-error-text'

describe('adminErrorText', () => {
  it('maps known API codes', () => {
    expect(adminErrorText('EMAIL_TAKEN')).toBe('Такая почта уже занята')
    expect(adminErrorText('FORBIDDEN')).toBe('Недостаточно прав')
    expect(adminErrorText('NOT_FOUND')).toBe('Запись не найдена')
    expect(adminErrorText('TRANSFER_REQUIRED')).toBe('Передайте сообщества другому управляющему')
    expect(adminErrorText('TRANSFER_TARGET_INVALID')).toBe('Выберите действующего управляющего')
    expect(adminErrorText('ACCOUNT_DISABLED')).toBe('Учётная запись отключена')
    expect(adminErrorText('VALIDATION_ERROR')).toBe('Проверьте поля формы')
    expect(adminErrorText('INVALID_CREDENTIALS')).toBe('Неверная почта или пароль')
    expect(adminErrorText('DUPLICATE_SECTION')).toBe('Раздел указан дважды')
    expect(adminErrorText('NO_COMMUNITY')).toBe('Сначала нужно сообщество')
    expect(adminErrorText('INVALID_TRANSITION')).toBe('Такой переход статуса недоступен')
    expect(adminErrorText('COMMENT_REQUIRED')).toBe('Напишите, что произошло')
    expect(adminErrorText('INVITE_INVALID')).toBe('Код приглашения не действует')
    expect(adminErrorText('MANAGER_INVALID')).toBe('Выберите действующего управляющего')
  })

  it('falls back for an unknown code', () => {
    expect(adminErrorText('SOMETHING_ELSE')).toBe('Не удалось выполнить запрос')
  })
})
