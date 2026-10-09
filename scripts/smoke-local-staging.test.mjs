import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, before, describe, it } from 'node:test'
import { assertReadyDependencies, checkJsonEndpoint } from './smoke-local-staging.mjs'

let origin
let server

before(async () => {
  server = createServer((request, response) => {
    if (request.url === '/healthy') {
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ status: 'healthy' }))
      return
    }

    response.writeHead(503, { 'content-type': 'application/problem+json' })
    response.end(JSON.stringify({ status: 503 }))
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  origin = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  )
})

describe('local staging smoke checks', () => {
  it('accepts a successful JSON response matching the expected fields', async () => {
    await assert.doesNotReject(checkJsonEndpoint('web', `${origin}/healthy`, { status: 'healthy' }))
  })

  it('rejects an unhealthy HTTP response', async () => {
    await assert.rejects(
      checkJsonEndpoint('api', `${origin}/unhealthy`, { status: 'ready' }),
      /api returned HTTP 503/u,
    )
  })

  it('rejects a response that does not match the expected fields', async () => {
    await assert.rejects(
      checkJsonEndpoint('web', `${origin}/healthy`, { status: 'ready' }),
      /web response field status/u,
    )
  })

  it('requires every local dependency to report up', () => {
    const checks = Object.fromEntries(
      ['database', 'redis', 'objectStorage', 'smtp', 'malwareScanner'].map((name) => [
        name,
        { status: 'up' },
      ]),
    )

    assert.doesNotThrow(() => assertReadyDependencies({ status: 'ready', checks }))
    delete checks.smtp
    assert.throws(
      () => assertReadyDependencies({ status: 'ready', checks }),
      /readiness check smtp did not report up/u,
    )
  })
})
