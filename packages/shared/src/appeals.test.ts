import { describe, expect, it } from 'vitest'
import { CreateAppealSchema, appealTransitionError } from './appeals.js'

describe('appeal schemas', () => {
  it('trims a valid appeal', () => {
    const parsed = CreateAppealSchema.parse({
      category: 'plumbing',
      title: '  Течёт стояк  ',
      body: '  На третьем этаже мокрый потолок у шахты.  ',
      place: '  Подъезд 2  ',
    })
    expect(parsed.title).toBe('Течёт стояк')
  })

  it('rejects a short title', () => {
    expect(() =>
      CreateAppealSchema.parse({
        category: 'yard',
        title: 'Ок',
        body: 'Длинный текст проблемы в доме.',
        place: 'Двор',
      }),
    ).toThrow()
  })
})

describe('appeal transitions', () => {
  it('lets the manager take a new appeal into work with a comment', () => {
    expect(appealTransitionError('new', 'in_progress', false, true, 'Завтра в 10')).toBeNull()
  })

  it('refuses a resident work status', () => {
    expect(appealTransitionError('new', 'in_progress', true, false, 'Завтра в 10')).toBe('FORBIDDEN')
  })

  it('refuses a manager cancelling for the author', () => {
    expect(appealTransitionError('new', 'cancelled', false, true, '')).toBe('FORBIDDEN')
  })

  it('requires a comment for the result', () => {
    expect(appealTransitionError('in_progress', 'resolved', false, true, 'ок')).toBe('COMMENT_REQUIRED')
  })

  it('rejects a repeated final status', () => {
    expect(appealTransitionError('resolved', 'resolved', false, true, 'Ещё раз')).toBe('INVALID_TRANSITION')
  })

  it('lets the author cancel a new appeal without a comment', () => {
    expect(appealTransitionError('new', 'cancelled', true, false, '')).toBeNull()
  })

  it('lets the manager reject an open appeal and then stops', () => {
    expect(appealTransitionError('new', 'rejected', false, true, 'Не наша зона')).toBeNull()
    expect(appealTransitionError('in_progress', 'rejected', false, true, 'Не будем чинить')).toBeNull()
    expect(appealTransitionError('new', 'rejected', false, true, 'ок')).toBe('COMMENT_REQUIRED')
    expect(appealTransitionError('new', 'rejected', true, false, 'Не наша зона')).toBe('FORBIDDEN')
    expect(appealTransitionError('rejected', 'in_progress', false, true, 'Открываю снова')).toBe(
      'INVALID_TRANSITION',
    )
    expect(appealTransitionError('cancelled', 'rejected', false, true, 'Поздно')).toBe('INVALID_TRANSITION')
  })
})
