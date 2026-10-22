import { describe, expect, it } from 'vitest'
import { MagicLinkRequestSchema, ProfileCompleteSchema } from './auth'

describe('authentication inputs', () => {
  it('normalizes a magic-link email', () => {
    expect(MagicLinkRequestSchema.parse({ email: '  ASHA@EXAMPLE.COM ' })).toEqual({
      email: 'asha@example.com',
    })
  })

  it('rejects a blank display name', () => {
    expect(ProfileCompleteSchema.safeParse({ displayName: '   ' }).success).toBe(false)
  })
})
