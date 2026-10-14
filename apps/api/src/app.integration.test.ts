import { Controller, Get, type INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import {
  ProblemDetailsSchema,
  ReadinessResponseSchema,
  ServiceMetadataSchema,
} from '@tenvero/contracts'
import type { Server } from 'node:http'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppModule } from './app.module.js'
import { configureApplication } from './bootstrap.js'
import { ReadinessService } from './health/readiness.service.js'
import { PlatformLogger } from './logging/platform-logger.js'

@Controller('test')
class FailureController {
  @Get('failure')
  fail(): never {
    throw new Error('database password must never reach the response')
  }
}

const ready = {
  status: 'ready' as const,
  checks: {
    database: { status: 'up' as const, latencyMs: 1 },
    redis: { status: 'up' as const, latencyMs: 1 },
    objectStorage: { status: 'up' as const, latencyMs: 1 },
    smtp: { status: 'up' as const, latencyMs: 1 },
    malwareScanner: { status: 'up' as const, latencyMs: 1 },
  },
}

function responseJson(response: { text: string }): unknown {
  return JSON.parse(response.text) as unknown
}

describe('platform API', () => {
  let app: INestApplication
  let server: Server
  const readiness = { check: vi.fn() }
  const requestLog = { info: vi.fn(), error: vi.fn() }

  beforeAll(async () => {
    Object.assign(process.env, {
      NODE_ENV: 'test',
      PORT: '4000',
      APP_VERSION: '1.2.3-test',
      DATABASE_URL: 'postgresql://tenvero:test@127.0.0.1:5432/tenvero',
      REDIS_URL: 'redis://127.0.0.1:6379',
      S3_ENDPOINT: 'http://127.0.0.1:9000',
      S3_REGION: 'ap-south-1',
      S3_BUCKET: 'tenvero-test-private',
      S3_ACCESS_KEY: 'tenvero-test',
      S3_SECRET_KEY: 'tenvero-test-secret',
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: '1025',
      CLAMAV_HOST: '127.0.0.1',
      CLAMAV_PORT: '3310',
      WEB_ORIGIN: 'http://localhost:3000',
      MAIL_FROM: 'noreply@tenvero.local',
      LOG_LEVEL: 'fatal',
    })

    const module = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [FailureController],
    })
      .overrideProvider(ReadinessService)
      .useValue(readiness)
      .overrideProvider(PlatformLogger)
      .useValue({ logger: requestLog })
      .compile()

    app = module.createNestApplication()
    configureApplication(app)
    await app.init()
    const httpServer: unknown = app.getHttpServer()
    server = httpServer as Server
  })

  beforeEach(() => {
    readiness.check.mockReset().mockResolvedValue(ready)
    requestLog.info.mockReset()
    requestLog.error.mockReset()
  })

  afterAll(async () => {
    await app.close()
  })

  it('generates a request ID and returns platform metadata', async () => {
    const response = await request(server).get('/api/v1/meta').expect(200)
    const metadata = ServiceMetadataSchema.parse(responseJson(response))

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/u)
    expect(metadata).toMatchObject({
      name: 'tenvero-api',
      product: 'Tenvero',
      version: '1.2.3-test',
      environment: 'test',
    })
  })

  it('preserves a caller-provided request ID', async () => {
    const response = await request(server)
      .get('/api/v1/health/live')
      .set('x-request-id', 'caller-request-42')
      .expect(200)

    expect(response.headers['x-request-id']).toBe('caller-request-42')
    expect(responseJson(response)).toEqual({ status: 'ok' })
  })

  it('returns structured 404 errors with the same request ID', async () => {
    const response = await request(server)
      .get('/api/v1/missing')
      .set('x-request-id', 'missing-route-1')
      .expect(404)

    const problem = ProblemDetailsSchema.parse(responseJson(response))
    expect(problem).toMatchObject({
      type: 'about:blank',
      title: 'Not Found',
      status: 404,
      code: 'NOT_FOUND',
      instance: '/api/v1/missing',
      requestId: 'missing-route-1',
    })
    expect(problem.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
  })

  it('excludes query values from error responses and request logs', async () => {
    const response = await request(server)
      .get('/api/v1/missing?magicLinkToken=should-not-leak')
      .expect(404)
    const problem = ProblemDetailsSchema.parse(responseJson(response))

    expect(problem.instance).toBe('/api/v1/missing')
    expect(requestLog.info).toHaveBeenCalledWith(
      expect.objectContaining({ route: '/api/v1/missing' }),
      'request completed',
    )
    expect(JSON.stringify(requestLog.info.mock.calls)).not.toContain('should-not-leak')
  })

  it('returns safe structured 500 errors', async () => {
    const response = await request(server).get('/api/v1/test/failure').expect(500)
    const problem = ProblemDetailsSchema.parse(responseJson(response))

    expect(problem).toMatchObject({
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
      detail: 'An unexpected error occurred.',
    })
    expect(JSON.stringify(problem)).not.toContain('database password')
  })

  it('returns readiness details when every dependency is available', async () => {
    const response = await request(server).get('/api/v1/health/ready').expect(200)

    expect(ReadinessResponseSchema.parse(responseJson(response))).toEqual(ready)
  })

  it('returns ProblemDetails when a readiness dependency is down', async () => {
    readiness.check.mockResolvedValueOnce({
      ...ready,
      status: 'unready',
      checks: {
        ...ready.checks,
        redis: { status: 'down', message: 'Connection refused' },
      },
    })

    const response = await request(server).get('/api/v1/health/ready').expect(503)

    expect(ProblemDetailsSchema.parse(responseJson(response))).toMatchObject({
      status: 503,
      code: 'DEPENDENCIES_UNAVAILABLE',
      errors: { redis: ['Connection refused'] },
    })
  })

  it('serves deterministic OpenAPI JSON and interactive docs', async () => {
    const specification = await request(server).get('/api/openapi.json').expect(200)
    await request(server).get('/api/docs').expect(200)

    expect(responseJson(specification)).toMatchObject({
      info: { title: 'Tenvero API', version: '1.2.3-test' },
      paths: {
        '/api/v1/health/ready': {
          get: {
            responses: {
              200: {
                content: {
                  'application/json': { schema: { properties: { checks: { type: 'object' } } } },
                },
              },
            },
          },
        },
      },
    })
  })
})
