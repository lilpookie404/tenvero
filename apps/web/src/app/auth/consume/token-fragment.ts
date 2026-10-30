export function readMagicLinkToken(fragment: string) {
  const token = new URLSearchParams(fragment.startsWith('#') ? fragment.slice(1) : fragment).get(
    'token',
  )
  return token && /^[a-f0-9]{64}$/iu.test(token) ? token : null
}
