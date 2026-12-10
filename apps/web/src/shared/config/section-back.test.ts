import { describe, expect, it } from 'vitest'
import { residentBackTarget } from './section-back'

describe('residentBackTarget', () => {
  it('returns the appeals list from a card and the new form', () => {
    expect(residentBackTarget('/appeals/8a6edfdd-a64b-4bf7-a03b-1b0e559af0b7')).toBe('/')
    expect(residentBackTarget('/appeals/new')).toBe('/')
  })

  it('stays hidden on the list and the auth screens', () => {
    expect(residentBackTarget('/')).toBeNull()
    expect(residentBackTarget('/login')).toBeNull()
    expect(residentBackTarget('/register')).toBeNull()
  })
})
