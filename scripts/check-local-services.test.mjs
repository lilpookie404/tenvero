import assert from 'node:assert/strict'
import { createServer as createHttpServer } from 'node:http'
import { createServer as createTcpServer } from 'node:net'
import { after, before, describe, it } from 'node:test'
import { checkHttpEndpoint, checkLocalServices, checkTcpExchange } from './check-local-services.mjs'

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve(server.address().port))
  })
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  })
}

describe('local service checks', () => {
  const httpServer = createHttpServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end('{"status":"ok"}')
  })
  const tcpServer = createTcpServer((socket) => {
    socket.once('data', () => socket.end('PONG'))
  })
  let httpPort
  let tcpPort

  before(async () => {
    httpPort = await listen(httpServer)
    tcpPort = await listen(tcpServer)
  })

  after(async () => {
    await Promise.all([close(httpServer), close(tcpServer)])
  })

  it('reports an HTTP dependency as up after a successful response', async () => {
    const result = await checkHttpEndpoint(
      'object-storage',
      `http://127.0.0.1:${httpPort}/health`,
      500,
    )

    assert.equal(result.name, 'object-storage')
    assert.equal(result.status, 'up')
    assert.equal(typeof result.latencyMs, 'number')
  })

  it('verifies the expected response from a TCP dependency', async () => {
    const result = await checkTcpExchange('redis', {
      host: '127.0.0.1',
      port: tcpPort,
      payload: '*1\r\n$4\r\nPING\r\n',
      expected: 'PONG',
      timeoutMs: 500,
    })

    assert.equal(result.status, 'up')
  })

  it('reports an unavailable dependency without throwing', async () => {
    const result = await checkTcpExchange('offline', {
      host: '127.0.0.1',
      port: 1,
      payload: 'PING',
      expected: 'PONG',
      timeoutMs: 100,
    })

    assert.equal(result.status, 'down')
    assert.match(result.message, /refused|timeout|unavailable/iu)
  })

  it('checks only PostgreSQL and Mailpit and reports unavailable services as down', async () => {
    const results = await checkLocalServices({
      POSTGRES_HOST: '127.0.0.1',
      POSTGRES_PORT: '1',
      MAILPIT_HOST: '127.0.0.1',
      MAILPIT_HTTP_PORT: '1',
      LOCAL_CHECK_TIMEOUT_MS: '100',
    })

    assert.deepEqual(
      results.map((result) => result.name),
      ['postgres', 'mailpit'],
    )
    assert.ok(results.every((result) => result.status === 'down'))
  })
})
