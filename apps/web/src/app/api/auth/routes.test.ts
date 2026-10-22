import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  database: { $disconnect: vi.fn() },
  requestMagicLink: vi.fn(),
  consumeMagicLink: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('../../../lib/database', () => ({
  createApplicationDatabase: vi.fn(() => mocks.database),
}))
vi.mock('../../../lib/env', () => ({
  parseAppEnv: vi.fn(() => ({
    AUTH_RATE_LIMIT_SECRET: 'rate-limit-secret-for-tests-only-123456',
    TRUST_PROXY_HOPS: 1,
  })),
}))
vi.mock('../../../lib/mail/auth-mail', () => ({ sendMagicLink: vi.fn() }))
vi.mock('../../../lib/auth/service', () => ({
  createAuthService: vi.fn(() => ({
    requestMagicLink: mocks.requestMagicLink,
    consumeMagicLink: mocks.consumeMagicLink,
    logout: mocks.logout,
  })),
}))

import { POST as consume } from './consume/route'
import { POST as logout } from './logout/route'
import { POST as requestMagicLink } from './magic-links/route'

describe('authentication routes', () => {
  beforeEach(() => {
    mocks.database.$disconnect.mockReset().mockResolvedValue(undefined)
    mocks.requestMagicLink.mockReset().mockResolvedValue(undefined)
    mocks.consumeMagicLink
      .mockReset()
      .mockResolvedValue({ accountId: 'account-1', sessionToken: 'b'.repeat(64) })
    mocks.logout.mockReset().mockResolvedValue(undefined)
  })

  it('accepts a magic-link request without exposing whether the email exists', async () => {
    const response = await requestMagicLink(
      new Request('http://tenvero.test/api/auth/magic-links', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.8, 10.0.0.2' },
        body: JSON.stringify({ email: 'Owner@example.com' }),
      }),
    )

    expect(response.status).toBe(202)
    await expect(response.json()).resolves.toEqual({ status: 'accepted' })
    expect(mocks.requestMagicLink).toHaveBeenCalledWith('owner@example.com', '203.0.113.8')
    expect(mocks.database.$disconnect).toHaveBeenCalledOnce()
  })

  it('sets an HTTP-only session cookie only after consuming a valid link', async () => {
    const response = await consume(
      new Request('http://tenvero.test/api/auth/consume', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: 'a'.repeat(64) }),
      }),
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toMatch(
      /^tenvero_session=b+; Path=\/; HttpOnly; SameSite=Lax;/u,
    )
  })

  it('clears the session cookie and revokes the matching session on logout', async () => {
    const response = await logout(
      new Request('http://tenvero.test/api/auth/logout', {
        method: 'POST',
        headers: { cookie: 'other=value; tenvero_session=session-token' },
      }),
    )

    expect(response.status).toBe(204)
    expect(mocks.logout).toHaveBeenCalledWith('session-token')
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0')
  })
})
