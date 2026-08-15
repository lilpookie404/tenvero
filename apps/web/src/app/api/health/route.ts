export const runtime = 'nodejs'

export function GET(): Response {
  return Response.json(
    { status: 'healthy', service: 'tenvero-web' },
    { headers: { 'cache-control': 'no-store' } },
  )
}
