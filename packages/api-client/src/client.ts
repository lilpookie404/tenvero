import createClient, { type Client } from 'openapi-fetch'
import type { paths } from './generated/schema'

export type TypedTenveroClient = Client<paths>

export type CreateApiClientOptions = {
  baseUrl: string
  fetch?: typeof globalThis.fetch
}

export function createApiClient(options: CreateApiClientOptions): TypedTenveroClient {
  return createClient<paths>({
    baseUrl: options.baseUrl.replace(/\/$/u, ''),
    ...(options.fetch ? { fetch: options.fetch } : {}),
  })
}
