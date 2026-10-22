import { createApplicationDatabase } from '../../../../lib/database'
import { parseAppEnv } from '../../../../lib/env'
import { createAuthService } from '../../../../lib/auth/service'
import { sendMagicLink } from '../../../../lib/mail/auth-mail'
import { sessionCookieName } from '../../../../lib/auth/session'

export const runtime = 'nodejs'

export async function POST(request: Request): Promise<Response> {
  const sessionToken = request.headers
    .get('cookie')
    ?.split(';')
    .map((entry) => entry.trim().split('='))
    .find(([name]) => name === sessionCookieName)?.[1]
  const environment = parseAppEnv(process.env)
  const database = createApplicationDatabase()
  try {
    if (sessionToken) {
      await createAuthService({
        database,
        rateLimitSecret: environment.AUTH_RATE_LIMIT_SECRET,
        sendMagicLink,
      }).logout(sessionToken)
    }
    return new Response(null, {
      status: 204,
      headers: { 'set-cookie': `${sessionCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` },
    })
  } finally {
    await database.$disconnect()
  }
}
