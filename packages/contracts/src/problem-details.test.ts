import { describe, expect, it } from 'vitest'
import { ProblemDetailsSchema } from './problem-details.js'

describe('ProblemDetailsSchema', () => {
  it('accepts a complete structured API error', () => {
    const problem = ProblemDetailsSchema.parse({
      type: 'https://tenvero.example/problems/invalid-request',
      title: 'Invalid request',
      status: 422,
      code: 'INVALID_REQUEST',
      detail: 'Two fields need attention.',
      instance: '/api/v1/example',
      requestId: '2ce54e5c-4345-44f5-acf0-bb21bb5e5d41',
      timestamp: '2026-08-15T10:00:00.000Z',
      errors: { email: ['Enter a valid email address.'] },
    })

    expect(problem.status).toBe(422)
    expect(problem.errors).toEqual({ email: ['Enter a valid email address.'] })
  })

  it('rejects non-HTTP status codes and malformed timestamps', () => {
    const result = ProblemDetailsSchema.safeParse({
      type: 'about:blank',
      title: 'Broken',
      status: 99,
      code: 'BROKEN',
      requestId: 'request-1',
      timestamp: 'yesterday',
    })

    expect(result.success).toBe(false)
  })
})
