import { describe, expect, it } from 'vitest'
import { parseAppEnv } from './env'

const localEnvironment = {
  APP_ORIGIN: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://tenvero:password@localhost:5432/tenvero',
  MAIL_FROM: 'noreply@tenvero.local',
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  AUTH_RATE_LIMIT_SECRET: 'local-rate-limit-secret-must-be-at-least-32-chars',
}

describe('parseAppEnv', () => {
  it('parses a complete local environment and defaults proxy hops', () => {
    expect(parseAppEnv(localEnvironment)).toEqual({
      ...localEnvironment,
      SMTP_PORT: 1025,
      TRUST_PROXY_HOPS: 0,
    })
  })

  it.each([
    [{ ...localEnvironment, DATABASE_URL: undefined }],
    [{ ...localEnvironment, APP_ORIGIN: 'not-a-url' }],
    [{ ...localEnvironment, MAIL_FROM: 'not-an-email' }],
    [{ ...localEnvironment, AUTH_RATE_LIMIT_SECRET: 'too-short' }],
  ])('rejects an invalid application environment', (environment) => {
    expect(() => parseAppEnv(environment)).toThrow('Invalid application environment')
  })
})
