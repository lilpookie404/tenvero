import { createApplicationDatabase } from '../../../../lib/database'
import { parseAppEnv } from '../../../../lib/env'
import { createAuthService } from '../../../../lib/auth/service'
import { sendMagicLink } from '../../../../lib/mail/auth-mail'
import { MagicLinkRequestSchema } from '../../../../lib/schemas/auth'

export const runtime = 'nodejs'

function getClientIp(request: Request, trustedProxyHops: number): string | undefined {
  if (trustedProxyHops === 0) return undefined
  const addresses = request.headers
    .get('x-forwarded-for')
    ?.split(',')
    .map((address) => address.trim())
    .filter(Boolean)
  return addresses?.at(-(trustedProxyHops + 1)) ?? addresses?.at(-1)
}

export async function POST(request: Request): Promise<Response> {
  const input = MagicLinkRequestSchema.safeParse(await request.json().catch(() => undefined))
  if (!input.success) return Response.json({ error: 'Invalid request' }, { status: 400 })

  const environment = parseAppEnv(process.env)
  const database = createApplicationDatabase()
  try {
    const clientIp = getClientIp(request, environment.TRUST_PROXY_HOPS)
    await createAuthService({
      database,
      rateLimitSecret: environment.AUTH_RATE_LIMIT_SECRET,
      sendMagicLink,
    }).requestMagicLink(input.data.email, clientIp)
    return Response.json({ status: 'accepted' }, { status: 202 })
  } finally {
    await database.$disconnect()
  }
}
