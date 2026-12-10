import { describe, expect, it } from 'vitest'
import { appealFieldErrors } from './appeal-field-errors'

const filled = {
  category: 'elevator' as const,
  title: 'Кнопка не пашет',
  body: 'Кнопка лифта не нажимается уже второй день',
  place: '35, 24',
}

describe('appealFieldErrors', () => {
  it('explains a short description when the other fields are filled', () => {
    expect(appealFieldErrors({ ...filled, body: 'Не пашет' })).toEqual({
      body: 'Что случилось: от 10 до 2000 символов',
    })
  })

  it('explains a short title and a short place', () => {
    expect(appealFieldErrors({ ...filled, title: 'Ли', place: '5' })).toEqual({
      title: 'Заголовок от 3 до 120 символов',
      place: 'Номер дома и квартиры: от 2 до 120 символов',
    })
  })

  it('accepts a complete appeal', () => {
    expect(appealFieldErrors(filled)).toEqual({})
  })
})
