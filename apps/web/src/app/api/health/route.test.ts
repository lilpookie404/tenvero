import { beforeEach, describe, expect, it, vi } from 'vitest'

const database = {
  $disconnect: vi.fn(),
  $queryRaw: vi.fn(),
}

vi.mock('../../../lib/database', () => ({
  createApplicationDatabase: vi.fn(() => database),
}))

import { createApplicationDatabase } from '../../../lib/database'
import { GET } from './route'

describe('GET /api/health', () => {
  beforeEach(() => {
    database.$queryRaw.mockReset().mockResolvedValue([{ '?column?': 1 }])
    database.$disconnect.mockReset().mockResolvedValue(undefined)
    vi.mocked(createApplicationDatabase).mockClear()
  })

  it('returns healthy after PostgreSQL responds and disconnects', async () => {
    const response = await GET()

    await expect(response.json()).resolves.toEqual({ status: 'healthy', service: 'tenvero-web' })
    expect(response.status).toBe(200)
    expect(createApplicationDatabase).toHaveBeenCalledOnce()
    expect(database.$queryRaw).toHaveBeenCalledOnce()
    expect(database.$disconnect).toHaveBeenCalledOnce()
  })

  it('returns unavailable without exposing a database error and disconnects', async () => {
    database.$queryRaw.mockRejectedValue(new Error('password authentication failed'))

    const response = await GET()

    await expect(response.json()).resolves.toEqual({
      status: 'unavailable',
      service: 'tenvero-web',
    })
    expect(response.status).toBe(503)
    expect(database.$disconnect).toHaveBeenCalledOnce()
  })
})
