import { describe, expect, it } from 'vitest'
import { sectionBackTarget } from './section-back'

describe('sectionBackTarget', () => {
  it('returns the section list for an appeal and a community card', () => {
    expect(sectionBackTarget('/appeals/8a6edfdd-a64b-4bf7-a03b-1b0e559af0b7')).toBe('/appeals')
    expect(sectionBackTarget('/communities/83120b80-3f14-4bf3-b9b4-833e706e4879')).toBe('/communities')
  })

  it('stays hidden on section roots and unknown pages', () => {
    expect(sectionBackTarget('/appeals')).toBeNull()
    expect(sectionBackTarget('/communities')).toBeNull()
    expect(sectionBackTarget('/')).toBeNull()
    expect(sectionBackTarget('/access')).toBeNull()
    expect(sectionBackTarget('/login')).toBeNull()
  })
})
