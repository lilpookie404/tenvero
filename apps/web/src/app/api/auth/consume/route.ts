import { createApplicationDatabase } from '../../../../lib/database'
import { parseAppEnv } from '../../../../lib/env'
import { createAuthService } from '../../../../lib/auth/service'
import { sendMagicLink } from '../../../../lib/mail/auth-mail'
import { sessionCookieName, sessionCookieOptions } from '../../../../lib/auth/session'

export const runtime = 'nodejs'

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => undefined)) as { token?: unknown } | undefined
  if (!body || typeof body.token !== 'string' || body.token.length !== 64) {
    return Response.json({ error: 'Invalid magic link' }, { status: 400 })
  }
  const environment = parseAppEnv(process.env)
  const database = createApplicationDatabase()
  try {
    const result = await createAuthService({
      database,
      rateLimitSecret: environment.AUTH_RATE_LIMIT_SECRET,
      sendMagicLink,
    }).consumeMagicLink(body.token)
    const response = Response.json({ status: 'authenticated', accountId: result.accountId })
    response.headers.append(
      'set-cookie',
      `${sessionCookieName}=${result.sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionCookieOptions.maxAge}${sessionCookieOptions.secure ? '; Secure' : ''}`,
    )
    return response
  } catch {
    return Response.json({ error: 'Invalid magic link' }, { status: 400 })
  } finally {
    await database.$disconnect()
  }
}
