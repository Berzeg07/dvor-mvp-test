import { describe, expect, it } from 'vitest'
import { residentErrorText } from './resident-error-text'

describe('residentErrorText', () => {
  it('maps invite and appeal errors', () => {
    expect(residentErrorText('INVITE_INVALID')).toBe('Код приглашения не действует')
    expect(residentErrorText('EMAIL_TAKEN')).toBe('Такая почта уже занята')
    expect(residentErrorText('VALIDATION_ERROR')).toBe('Проверьте поля формы')
    expect(residentErrorText('INVALID_CREDENTIALS')).toBe('Неверная почта или пароль')
    expect(residentErrorText('ACCOUNT_DISABLED')).toBe('Учётная запись отключена')
    expect(residentErrorText('NO_COMMUNITY')).toBe('Вы ещё не в сообществе')
    expect(residentErrorText('NOT_FOUND')).toBe('Обращение не найдено')
    expect(residentErrorText('FORBIDDEN')).toBe('Это действие недоступно')
    expect(residentErrorText('INVALID_TRANSITION')).toBe('Такой переход статуса недоступен')
    expect(residentErrorText('COMMENT_REQUIRED')).toBe('Напишите, что произошло')
  })

  it('falls back for an unknown code', () => {
    expect(residentErrorText('OTHER')).toBe('Не удалось выполнить запрос')
  })
})
