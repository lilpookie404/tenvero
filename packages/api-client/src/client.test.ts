import { readFile } from 'node:fs/promises'
import openapiTS, { astToString } from 'openapi-typescript'
import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from './client'

describe('generated Tenvero API client', () => {
  it('matches the checked-in OpenAPI document', async () => {
    const documentUrl = new URL('../openapi/openapi.json', import.meta.url)
    const generatedUrl = new URL('./generated/schema.ts', import.meta.url)
    const expected = astToString(await openapiTS(documentUrl))

    await expect(readFile(generatedUrl, 'utf8')).resolves.toBe(expected)
  })

  it('uses the configured base URL', async () => {
    const fetchMock = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      Response.json({
        name: 'tenvero-api',
        product: 'Tenvero',
        version: 'test',
        environment: 'test',
        node: 'v24',
      }),
    )
    const client = createApiClient({ baseUrl: 'https://internal.tenvero.test', fetch: fetchMock })

    await client.GET('/api/v1/meta')

    const request = fetchMock.mock.calls[0]?.[0]
    expect(request instanceof Request ? request.url : String(request)).toBe(
      'https://internal.tenvero.test/api/v1/meta',
    )
  })
})
