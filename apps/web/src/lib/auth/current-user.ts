import { cookies } from 'next/headers'
import { createApplicationDatabase } from '../database'
import { parseAppEnv } from '../env'
import { sendMagicLink } from '../mail/auth-mail'
import { createAuthService } from './service'
import { sessionCookieName } from './session'

export async function getCurrentUser() {
  const sessionToken = (await cookies()).get(sessionCookieName)?.value
  if (!sessionToken) return null

  const database = createApplicationDatabase()
  try {
    return await createAuthService({
      database,
      rateLimitSecret: parseAppEnv(process.env).AUTH_RATE_LIMIT_SECRET,
      sendMagicLink,
    }).getSession(sessionToken)
  } finally {
    await database.$disconnect()
  }
}
