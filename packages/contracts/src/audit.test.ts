import { describe, expect, it } from 'vitest'
import { AuditEventDraftSchema } from './audit.js'

describe('AuditEventDraftSchema', () => {
  it('accepts a namespaced immutable event draft', () => {
    const event = AuditEventDraftSchema.parse({
      eventType: 'system.seeded',
      actorType: 'SYSTEM',
      resourceType: 'platform',
      resourceId: 'tenvero',
      audience: 'INTERNAL',
      metadata: { source: 'seed' },
    })

    expect(event.eventType).toBe('system.seeded')
    expect(event.metadata).toEqual({ source: 'seed' })
  })

  it.each(['seeded', 'System.Seeded', 'system seeded', 'system.'])(
    'rejects invalid event type %s',
    (eventType) => {
      const result = AuditEventDraftSchema.safeParse({
        eventType,
        actorType: 'SYSTEM',
        resourceType: 'platform',
        resourceId: 'tenvero',
        audience: 'INTERNAL',
        metadata: {},
      })

      expect(result.success).toBe(false)
    },
  )
})
