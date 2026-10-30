import { createHash, createHmac, randomBytes } from 'node:crypto'

const MAGIC_LINK_TTL_MS = 15 * 60 * 1000
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
const RATE_LIMIT_MAX_REQUESTS = 5
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

type MagicLink = {
  id: string
  email: string
  expiresAt: Date
  usedAt: Date | null
  revokedAt: Date | null
}

type Account = { id: string; email: string; displayName?: string | null }

export type AuthDatabase = {
  rateLimitAttempt: {
    deleteMany(args: { where: { occurredAt: { lt: Date } } }): Promise<unknown>
    count(args: { where: { scopeHash: string; occurredAt: { gte: Date } } }): Promise<number>
    create(args: { data: { scopeHash: string; occurredAt: Date } }): Promise<unknown>
  }
  magicLink: {
    create(args: { data: { email: string; tokenHash: string; expiresAt: Date } }): Promise<unknown>
    findUnique(args: { where: { tokenHash: string } }): Promise<MagicLink | null>
    updateMany(args: {
      where: { id: string; usedAt: null; revokedAt: null }
      data: { usedAt: Date }
    }): Promise<{ count: number }>
  }
  account: {
    upsert(args: {
      where: { email: string }
      create: { email: string }
      update: Record<string, never>
    }): Promise<Account>
    update(args: { where: { id: string }; data: { displayName: string } }): Promise<unknown>
  }
  session: {
    create(args: {
      data: { accountId: string; tokenHash: string; expiresAt: Date }
    }): Promise<unknown>
    findUnique(args: {
      where: { tokenHash: string }
      include: { account: true }
    }): Promise<{ expiresAt: Date; revokedAt: Date | null; account: Account } | null>
    updateMany(args: {
      where: { tokenHash: string; revokedAt: null }
      data: { revokedAt: Date }
    }): Promise<{ count: number }>
  }
  $transaction<T>(operation: (database: AuthDatabase) => Promise<T>): Promise<T>
}

type SendMagicLink = (input: { email: string; token: string }) => Promise<void>

export function createAuthService({
  database,
  rateLimitSecret,
  sendMagicLink,
}: {
  database: AuthDatabase
  rateLimitSecret: string
  sendMagicLink: SendMagicLink
}) {
  async function isRateLimited(scope: string, value: string) {
    const now = new Date()
    const windowStart = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS)
    const scopeHash = createHmac('sha256', rateLimitSecret)
      .update(`${scope}:${value}`)
      .digest('hex')

    return database.$transaction(async (transaction) => {
      await transaction.rateLimitAttempt.deleteMany({
        where: { occurredAt: { lt: windowStart } },
      })
      const attempts = await transaction.rateLimitAttempt.count({
        where: { scopeHash, occurredAt: { gte: windowStart } },
      })
      if (attempts >= RATE_LIMIT_MAX_REQUESTS) return true
      await transaction.rateLimitAttempt.create({ data: { scopeHash, occurredAt: now } })
      return false
    })
  }

  return {
    async requestMagicLink(email: string, clientIp?: string): Promise<void> {
      const normalizedEmail = email.trim().toLowerCase()
      const [emailLimited, ipLimited] = await Promise.all([
        isRateLimited('email', normalizedEmail),
        ...(clientIp ? [isRateLimited('ip', clientIp)] : []),
      ])

      if (emailLimited || ipLimited) return

      const token = randomBytes(32).toString('hex')
      await database.magicLink.create({
        data: {
          email: normalizedEmail,
          tokenHash: createHash('sha256').update(token).digest('hex'),
          expiresAt: new Date(Date.now() + MAGIC_LINK_TTL_MS),
        },
      })
      await sendMagicLink({ email: normalizedEmail, token })
    },
    async consumeMagicLink(token: string) {
      const tokenHash = createHash('sha256').update(token).digest('hex')
      return database.$transaction(async (transaction) => {
        const link = await transaction.magicLink.findUnique({ where: { tokenHash } })
        if (!link || link.expiresAt <= new Date() || link.usedAt || link.revokedAt) {
          throw new Error('Invalid magic link')
        }
        const consumed = await transaction.magicLink.updateMany({
          where: { id: link.id, usedAt: null, revokedAt: null },
          data: { usedAt: new Date() },
        })
        if (consumed.count !== 1) throw new Error('Invalid magic link')
        const account = await transaction.account.upsert({
          where: { email: link.email },
          create: { email: link.email },
          update: {},
        })
        const sessionToken = randomBytes(32).toString('hex')
        await transaction.session.create({
          data: {
            accountId: account.id,
            tokenHash: createHash('sha256').update(sessionToken).digest('hex'),
            expiresAt: new Date(Date.now() + SESSION_TTL_MS),
          },
        })
        return { accountId: account.id, email: account.email, sessionToken }
      })
    },
    async completeProfile(accountId: string, displayName: string) {
      await database.account.update({
        where: { id: accountId },
        data: { displayName: displayName.trim() },
      })
    },
    async getSession(
      token: string,
    ): Promise<{ accountId: string; email: string; displayName: string | null } | null> {
      const session = await database.session.findUnique({
        where: { tokenHash: createHash('sha256').update(token).digest('hex') },
        include: { account: true },
      })
      if (!session || session.expiresAt <= new Date() || session.revokedAt) return null
      return {
        accountId: session.account.id,
        email: session.account.email,
        displayName: session.account.displayName ?? null,
      }
    },
    async logout(sessionToken: string) {
      await database.session.updateMany({
        where: {
          tokenHash: createHash('sha256').update(sessionToken).digest('hex'),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      })
    },
  }
}
