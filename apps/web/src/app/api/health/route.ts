import { createApplicationDatabase } from '../../../lib/database'

export const runtime = 'nodejs'

export async function GET(): Promise<Response> {
  const database = createApplicationDatabase()

  try {
    await database.$queryRaw`SELECT 1`
    return Response.json(
      { status: 'healthy', service: 'tenvero-web' },
      { headers: { 'cache-control': 'no-store' } },
    )
  } catch {
    return Response.json(
      { status: 'unavailable', service: 'tenvero-web' },
      { status: 503, headers: { 'cache-control': 'no-store' } },
    )
  } finally {
    await database.$disconnect()
  }
}
