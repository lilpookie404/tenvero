import { describe, expect, it } from 'vitest'
import { ReadinessResponseSchema, ServiceMetadataSchema } from './health.js'

describe('foundation response contracts', () => {
  it('accepts service metadata with a runtime version', () => {
    const metadata = ServiceMetadataSchema.parse({
      name: 'tenvero-api',
      product: 'Tenvero',
      version: '0.0.0-local',
      environment: 'development',
      node: '24.18.0',
    })

    expect(metadata.name).toBe('tenvero-api')
  })

  it('requires every readiness dependency to have an explicit state', () => {
    const result = ReadinessResponseSchema.safeParse({
      status: 'ready',
      checks: {
        database: { status: 'up' },
      },
    })

    expect(result.success).toBe(false)
  })
})
