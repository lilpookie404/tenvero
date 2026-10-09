import { pathToFileURL } from 'node:url'

export async function checkJsonEndpoint(name, url, expected, timeoutMs = 10_000) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })

  if (!response.ok) {
    throw new Error(`${name} returned HTTP ${response.status}`)
  }

  const payload = await response.json()
  for (const [field, value] of Object.entries(expected)) {
    if (payload[field] !== value) {
      throw new Error(
        `${name} response field ${field} was ${JSON.stringify(payload[field])}, expected ${JSON.stringify(value)}`,
      )
    }
  }

  return payload
}

async function checkTextEndpoint(name, url, expectedText, timeoutMs = 10_000) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })

  if (!response.ok) {
    throw new Error(`${name} returned HTTP ${response.status}`)
  }

  const body = await response.text()
  if (!body.includes(expectedText)) {
    throw new Error(`${name} response did not contain ${JSON.stringify(expectedText)}`)
  }
}

const readinessDependencies = ['database', 'redis', 'objectStorage', 'smtp', 'malwareScanner']

export function assertReadyDependencies(payload) {
  for (const dependency of readinessDependencies) {
    if (payload.checks?.[dependency]?.status !== 'up') {
      throw new Error(`readiness check ${dependency} did not report up`)
    }
  }
}

export async function smokeLocalStaging(env = process.env) {
  const webOrigin = env.STAGING_WEB_ORIGIN ?? 'http://127.0.0.1:3000'
  const apiOrigin = env.STAGING_API_ORIGIN ?? 'http://127.0.0.1:4000'

  const [, , readiness] = await Promise.all([
    checkJsonEndpoint('web health', `${webOrigin}/api/health`, {
      status: 'healthy',
      service: 'tenvero-web',
    }),
    checkJsonEndpoint('API metadata', `${apiOrigin}/api/v1/meta`, { product: 'Tenvero' }),
    checkJsonEndpoint('API readiness', `${apiOrigin}/api/v1/health/ready`, { status: 'ready' }),
    checkTextEndpoint('web shell', webOrigin, 'One tenancy. Two sides. One trusted record.'),
  ])

  assertReadyDependencies(readiness)
}

async function main() {
  await smokeLocalStaging()
  process.stdout.write('Tenvero local staging smoke check passed.\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
