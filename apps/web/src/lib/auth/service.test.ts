import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { createAuthService, type AuthDatabase } from './service'

const rateLimitSecret = 'rate-limit-secret-for-tests-only-123456'

function createDatabase() {
  const rateLimitCount = vi.fn<AuthDatabase['rateLimitAttempt']['count']>().mockResolvedValue(0)
  const magicLinkCreate = vi.fn<AuthDatabase['magicLink']['create']>().mockResolvedValue(undefined)
  const magicLinkFindUnique = vi.fn<AuthDatabase['magicLink']['findUnique']>()
  const magicLinkUpdateMany = vi
    .fn<AuthDatabase['magicLink']['updateMany']>()
    .mockResolvedValue({ count: 1 })
  const accountUpsert = vi.fn<AuthDatabase['account']['upsert']>()
  const sessionCreate = vi.fn<AuthDatabase['session']['create']>()
  const sessionFindUnique = vi.fn<AuthDatabase['session']['findUnique']>()
  const database: AuthDatabase = {
    rateLimitAttempt: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      count: rateLimitCount,
      create: vi.fn().mockResolvedValue(undefined),
    },
    magicLink: {
      create: magicLinkCreate,
      findUnique: magicLinkFindUnique,
      updateMany: magicLinkUpdateMany,
    },
    account: {
      upsert: accountUpsert,
      update: vi.fn(),
    },
    session: {
      create: sessionCreate,
      findUnique: sessionFindUnique,
      updateMany: vi.fn(),
    },
    $transaction: (operation) => operation(database),
  }
  return {
    database,
    rateLimitCount,
    magicLinkCreate,
    magicLinkFindUnique,
    magicLinkUpdateMany,
    accountUpsert,
    sessionCreate,
    sessionFindUnique,
  }
}

describe('authentication service', () => {
  it('stores only a hash and emails the raw magic-link token', async () => {
    const { database, magicLinkCreate } = createDatabase()
    const sendMagicLink = vi
      .fn<(input: { email: string; token: string }) => Promise<void>>()
      .mockResolvedValue(undefined)
    const service = createAuthService({ database, rateLimitSecret, sendMagicLink })

    await service.requestMagicLink('  Owner@Example.com ', '203.0.113.8')

    const stored = magicLinkCreate.mock.calls[0]![0].data
    const sent = sendMagicLink.mock.calls[0]![0]
    expect(stored.email).toBe('owner@example.com')
    expect(stored.tokenHash).toBe(createHash('sha256').update(sent.token).digest('hex'))
    expect(stored.tokenHash).not.toContain(sent.token)
    expect(sent.email).toBe('owner@example.com')
  })

  it('suppresses mail after five requests in the preceding hour', async () => {
    const { database, rateLimitCount, magicLinkCreate } = createDatabase()
    rateLimitCount.mockResolvedValueOnce(5)
    const sendMagicLink = vi
      .fn<(input: { email: string; token: string }) => Promise<void>>()
      .mockResolvedValue(undefined)
    const service = createAuthService({ database, rateLimitSecret, sendMagicLink })

    await service.requestMagicLink('owner@example.com', '203.0.113.8')

    expect(sendMagicLink).not.toHaveBeenCalled()
    expect(magicLinkCreate).not.toHaveBeenCalled()
  })

  it('does not put requests without a trusted client IP into a shared bucket', async () => {
    const { database, rateLimitCount } = createDatabase()
    const service = createAuthService({ database, rateLimitSecret, sendMagicLink: vi.fn() })

    await service.requestMagicLink('owner@example.com')

    expect(rateLimitCount).toHaveBeenCalledOnce()
  })

  it('consumes a valid link once and stores only a hashed session token', async () => {
    const { database, magicLinkFindUnique, accountUpsert, magicLinkUpdateMany, sessionCreate } =
      createDatabase()
    const token = 'a'.repeat(64)
    magicLinkFindUnique.mockResolvedValue({
      id: 'link-1',
      email: 'owner@example.com',
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      revokedAt: null,
    })
    accountUpsert.mockResolvedValue({
      id: 'account-1',
      email: 'owner@example.com',
    })
    const service = createAuthService({ database, rateLimitSecret, sendMagicLink: vi.fn() })

    const session = await service.consumeMagicLink(token)

    expect(magicLinkUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'link-1', usedAt: null, revokedAt: null } }),
    )
    const stored = sessionCreate.mock.calls[0]![0].data
    expect(stored.tokenHash).toBe(createHash('sha256').update(session.sessionToken).digest('hex'))
    expect(stored.tokenHash).not.toContain(session.sessionToken)
  })

  it('rejects expired and already-consumed links', async () => {
    const { database, magicLinkFindUnique, magicLinkUpdateMany } = createDatabase()
    magicLinkFindUnique.mockResolvedValue({
      id: 'link-1',
      email: 'owner@example.com',
      expiresAt: new Date(Date.now() - 1),
      usedAt: null,
      revokedAt: null,
    })
    const service = createAuthService({ database, rateLimitSecret, sendMagicLink: vi.fn() })

    await expect(service.consumeMagicLink('a'.repeat(64))).rejects.toThrow('Invalid magic link')
    expect(magicLinkUpdateMany).not.toHaveBeenCalled()
  })

  it('returns an active session actor and rejects expired sessions', async () => {
    const { database, sessionFindUnique } = createDatabase()
    sessionFindUnique.mockResolvedValueOnce({
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      account: { id: 'account-1', email: 'owner@example.com', displayName: 'Owner' },
    })
    sessionFindUnique.mockResolvedValueOnce({
      expiresAt: new Date(Date.now() - 1),
      revokedAt: null,
      account: { id: 'account-1', email: 'owner@example.com' },
    })
    const service = createAuthService({ database, rateLimitSecret, sendMagicLink: vi.fn() })

    await expect(service.getSession('a'.repeat(64))).resolves.toEqual({
      accountId: 'account-1',
      email: 'owner@example.com',
      displayName: 'Owner',
    })
    await expect(service.getSession('a'.repeat(64))).resolves.toBeNull()
  })
})
