import { describe, expect, it } from 'vitest'
import { MagicLinkRequestSchema, ProfileCompleteSchema } from './auth.js'

describe('authentication contracts', () => {
  it('rejects a blank display name', () => {
    expect(ProfileCompleteSchema.safeParse({ displayName: '   ' }).success).toBe(false)
  })

  it('accepts a display name after trimming surrounding whitespace', () => {
    expect(ProfileCompleteSchema.parse({ displayName: '  Asha Patel  ' })).toEqual({
      displayName: 'Asha Patel',
    })
  })

  it('rejects an invalid magic-link email', () => {
    expect(MagicLinkRequestSchema.safeParse({ email: 'not-an-email' }).success).toBe(false)
  })
})
