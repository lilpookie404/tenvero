import { createConnection } from 'node:net'
import { pathToFileURL } from 'node:url'

function elapsedMilliseconds(startedAt) {
  return Math.max(0, Math.round(performance.now() - startedAt))
}

function down(name, startedAt, error) {
  const message = error instanceof Error ? error.message : 'Service unavailable'
  return { name, status: 'down', latencyMs: elapsedMilliseconds(startedAt), message }
}

export async function checkHttpEndpoint(name, url, timeoutMs = 2_000) {
  const startedAt = performance.now()

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    await response.body?.cancel()
    return { name, status: 'up', latencyMs: elapsedMilliseconds(startedAt) }
  } catch (error) {
    return down(name, startedAt, error)
  }
}

export function checkTcpPort(name, options) {
  const { host, port, timeoutMs = 2_000 } = options
  const startedAt = performance.now()

  return new Promise((resolve) => {
    const socket = createConnection({ host, port })
    let settled = false

    const finish = (result) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve(result)
    }

    socket.setTimeout(timeoutMs)
    socket.once('connect', () =>
      finish({ name, status: 'up', latencyMs: elapsedMilliseconds(startedAt) }),
    )
    socket.once('timeout', () => finish(down(name, startedAt, new Error('Connection timeout'))))
    socket.once('error', (error) => finish(down(name, startedAt, error)))
  })
}

export function checkTcpExchange(name, options) {
  const { host, port, payload, expected, timeoutMs = 2_000 } = options
  const startedAt = performance.now()

  return new Promise((resolve) => {
    const socket = createConnection({ host, port })
    let response = ''
    let settled = false

    const finish = (result) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolve(result)
    }

    socket.setTimeout(timeoutMs)
    socket.once('connect', () => socket.write(payload))
    socket.on('data', (chunk) => {
      response += chunk.toString('utf8')
      if (response.includes(expected)) {
        finish({ name, status: 'up', latencyMs: elapsedMilliseconds(startedAt) })
      }
    })
    socket.once('end', () => {
      if (!response.includes(expected)) {
        finish(down(name, startedAt, new Error(`Unexpected response: ${response || '<empty>'}`)))
      }
    })
    socket.once('timeout', () => finish(down(name, startedAt, new Error('Connection timeout'))))
    socket.once('error', (error) => finish(down(name, startedAt, error)))
  })
}

export async function checkLocalServices(env = process.env) {
  const timeoutMs = Number(env.LOCAL_CHECK_TIMEOUT_MS ?? 2_000)

  return Promise.all([
    checkTcpPort('postgres', {
      host: env.POSTGRES_HOST ?? '127.0.0.1',
      port: Number(env.POSTGRES_PORT ?? 5432),
      timeoutMs,
    }),
    checkTcpExchange('redis', {
      host: env.REDIS_HOST ?? '127.0.0.1',
      port: Number(env.REDIS_PORT ?? 6379),
      payload: '*1\r\n$4\r\nPING\r\n',
      expected: 'PONG',
      timeoutMs,
    }),
    checkHttpEndpoint(
      'minio',
      `http://${env.MINIO_HOST ?? '127.0.0.1'}:${env.MINIO_API_PORT ?? '9000'}/minio/health/live`,
      timeoutMs,
    ),
    checkHttpEndpoint(
      'mailpit',
      `http://${env.MAILPIT_HOST ?? '127.0.0.1'}:${env.MAILPIT_HTTP_PORT ?? '8025'}/api/v1/info`,
      timeoutMs,
    ),
    checkTcpExchange('clamav', {
      host: env.CLAMAV_HOST ?? '127.0.0.1',
      port: Number(env.CLAMAV_PORT ?? 3310),
      payload: 'zPING\0',
      expected: 'PONG',
      timeoutMs,
    }),
  ])
}

async function main() {
  const results = await checkLocalServices()

  for (const result of results) {
    const detail = result.message ? ` — ${result.message}` : ''
    process.stdout.write(`${result.name}: ${result.status} (${result.latencyMs}ms)${detail}\n`)
  }

  if (results.some((result) => result.status === 'down')) {
    process.exitCode = 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
