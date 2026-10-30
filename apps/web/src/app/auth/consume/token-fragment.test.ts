import { describe, expect, it } from 'vitest'
import { readMagicLinkToken } from './token-fragment'

describe('magic-link fragment', () => {
  it('reads the token value emitted by the authentication email', () => {
    const token = 'a'.repeat(64)

    expect(readMagicLinkToken(`#token=${token}`)).toBe(token)
  })

  it('rejects malformed or missing token values', () => {
    expect(readMagicLinkToken('#token=not-a-token')).toBeNull()
    expect(readMagicLinkToken('')).toBeNull()
  })
})
