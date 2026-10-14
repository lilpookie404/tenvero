import { describe, expect, it } from 'vitest'
import { parseApiEnv, parseWebEnv } from './env.js'

const completeApiEnv = {
  NODE_ENV: 'development',
  PORT: '4000',
  APP_VERSION: '0.0.0-local',
  DATABASE_URL: 'postgresql://tenvero:tenvero@localhost:5432/tenvero',
  REDIS_URL: 'redis://localhost:6379',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_REGION: 'ap-south-1',
  S3_BUCKET: 'tenvero-local-private',
  S3_ACCESS_KEY: 'tenvero-local',
  S3_SECRET_KEY: 'tenvero-local-secret',
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  CLAMAV_HOST: 'localhost',
  CLAMAV_PORT: '3310',
  WEB_ORIGIN: 'http://localhost:3000',
  MAIL_FROM: 'noreply@tenvero.local',
  LOG_LEVEL: 'info',
}

describe('runtime environment parsing', () => {
  it('coerces numeric API values and retains validated service URLs', () => {
    const env = parseApiEnv(completeApiEnv)

    expect(env.PORT).toBe(4000)
    expect(env.SMTP_PORT).toBe(1025)
    expect(env.DATABASE_URL).toBe(completeApiEnv.DATABASE_URL)
  })

  it('rejects an API environment without a database URL', () => {
    const missingDatabase = { ...completeApiEnv, DATABASE_URL: undefined }

    expect(() => parseApiEnv(missingDatabase)).toThrow('Invalid API environment')
  })

  it('rejects an API environment without a mail sender', () => {
    const missingMailFrom = { ...completeApiEnv, MAIL_FROM: undefined }

    expect(() => parseApiEnv(missingMailFrom)).toThrow('Invalid API environment')
  })

  it('accepts a zero-hop proxy setting', () => {
    const env = parseApiEnv({ ...completeApiEnv, TRUST_PROXY_HOPS: '0' })

    expect(env.TRUST_PROXY_HOPS).toBe(0)
  })

  it('rejects a negative proxy-hop setting', () => {
    expect(() => parseApiEnv({ ...completeApiEnv, TRUST_PROXY_HOPS: '-1' })).toThrow(
      'Invalid API environment',
    )
  })

  it('uses the AWS credential chain when static S3 credentials are absent', () => {
    const roleBasedEnv = {
      ...completeApiEnv,
      S3_ACCESS_KEY: undefined,
      S3_SECRET_KEY: undefined,
    }

    const env = parseApiEnv(roleBasedEnv)

    expect(env.S3_ACCESS_KEY).toBeUndefined()
    expect(env.S3_SECRET_KEY).toBeUndefined()
  })

  it('parses the server-only web origins', () => {
    const env = parseWebEnv({
      API_INTERNAL_URL: 'http://localhost:4000',
      APP_ORIGIN: 'http://localhost:3000',
      NEXT_PUBLIC_APP_ENV: 'local',
    })

    expect(env.API_INTERNAL_URL).toBe('http://localhost:4000')
    expect(env.NEXT_PUBLIC_APP_ENV).toBe('local')
  })

  it('accepts the CI web environment', () => {
    const env = parseWebEnv({
      API_INTERNAL_URL: 'http://localhost:4000',
      APP_ORIGIN: 'http://localhost:3000',
      NEXT_PUBLIC_APP_ENV: 'test',
    })

    expect(env.NEXT_PUBLIC_APP_ENV).toBe('test')
  })
})
