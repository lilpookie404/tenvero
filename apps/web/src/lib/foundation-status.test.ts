import { describe, expect, it, vi } from 'vitest'
import { loadFoundationStatus } from './foundation-status'

const metadata = {
  name: 'tenvero-api',
  product: 'Tenvero',
  version: '0.0.0-test',
  environment: 'test',
  node: 'v24.18.0',
}

const ready = {
  status: 'ready',
  checks: {
    database: { status: 'up', latencyMs: 12 },
    redis: { status: 'up', latencyMs: 4 },
    objectStorage: { status: 'up', latencyMs: 8 },
    smtp: { status: 'up', latencyMs: 5 },
    malwareScanner: { status: 'up', latencyMs: 19 },
  },
}

function jsonResponse(body: unknown, status = 200, contentType = 'application/json') {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': contentType },
  })
}

describe('loadFoundationStatus', () => {
  it('maps successful metadata and readiness responses into the seven-node spine', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>((input) => {
      const url = input instanceof Request ? input.url : String(input)
      return Promise.resolve(jsonResponse(url.endsWith('/api/v1/meta') ? metadata : ready))
    })

    const result = await loadFoundationStatus({ baseUrl: 'http://api.internal', fetch })

    expect(result.overall).toBe('ready')
    expect(result.apiVersion).toBe('0.0.0-test')
    expect(result.services).toHaveLength(7)
    expect(result.services.map(({ status }) => status)).toEqual(Array(7).fill('up'))
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('preserves dependency-level failures from a structured readiness error', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>((input) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url.endsWith('/api/v1/meta')) return Promise.resolve(jsonResponse(metadata))

      return Promise.resolve(
        jsonResponse(
          {
            type: 'https://tenvero.local/problems/dependencies-unavailable',
            title: 'Dependencies unavailable',
            status: 503,
            code: 'DEPENDENCIES_UNAVAILABLE',
            requestId: 'request-test',
            timestamp: '2026-08-15T06:55:44.456Z',
            errors: { redis: ['Connection refused'] },
          },
          503,
          'application/problem+json',
        ),
      )
    })

    const result = await loadFoundationStatus({ baseUrl: 'http://api.internal', fetch })
    const cache = result.services.find(({ key }) => key === 'redis')

    expect(result.overall).toBe('degraded')
    expect(cache).toMatchObject({ status: 'down', detail: 'Connection refused' })
    expect(result.services.filter(({ status }) => status === 'up')).toHaveLength(6)
    expect(result.services.filter(({ status }) => status === 'unknown')).toHaveLength(0)
  })

  it('keeps successful readiness data when metadata cannot be fetched', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>((input) => {
      const url = input instanceof Request ? input.url : String(input)
      return url.endsWith('/api/v1/meta')
        ? Promise.reject(new Error('Metadata connection failed'))
        : Promise.resolve(jsonResponse(ready))
    })

    const result = await loadFoundationStatus({ baseUrl: 'http://api.internal', fetch })
    const api = result.services.find(({ key }) => key === 'api')
    const dependencies = result.services.filter(({ key }) => !['web', 'api'].includes(key))

    expect(result.overall).toBe('degraded')
    expect(api).toMatchObject({ status: 'down' })
    expect(dependencies.every(({ status }) => status === 'up')).toBe(true)
  })
})
