export const sessionCookieName = 'tenvero_session'

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV !== 'development',
  path: '/',
  maxAge: 30 * 24 * 60 * 60,
}
