import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor } from './pagination.js'

describe('opaque pagination cursors', () => {
  it('round-trips an ordered record position without exposing JSON', () => {
    const position = {
      createdAt: '2026-08-15T10:00:00.000Z',
      id: '85c2c67c-d152-437a-b590-ac695fa1ffeb',
    }

    const cursor = encodeCursor(position)

    expect(cursor).not.toContain(position.id)
    expect(decodeCursor(cursor)).toEqual(position)
  })

  it('rejects malformed cursor input', () => {
    expect(() => decodeCursor('not-a-valid-cursor')).toThrow('Invalid pagination cursor')
  })
})
