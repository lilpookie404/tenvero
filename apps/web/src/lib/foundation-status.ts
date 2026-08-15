import { createApiClient } from '@tenvero/api-client'
import type { ServiceState } from '@tenvero/ui'
import type { FoundationStatus, FoundationStatusService } from '../components/status-shell'

type LoadFoundationStatusOptions = {
  baseUrl: string
  fetch?: typeof globalThis.fetch
}

const dependencyLabels = {
  database: 'Database',
  redis: 'Cache',
  objectStorage: 'Storage',
  smtp: 'Email',
  malwareScanner: 'Scanner',
} as const

type DependencyKey = keyof typeof dependencyLabels

function service(
  key: FoundationStatusService['key'],
  label: string,
  status: ServiceState,
  detail: string,
): FoundationStatusService {
  return { key, label, status, detail }
}

function unknownDependencies(): FoundationStatusService[] {
  return (Object.entries(dependencyLabels) as [DependencyKey, string][]).map(([key, label]) =>
    service(key, label, 'unknown', 'Not checked'),
  )
}

function dependenciesFromProblem(errors: Record<string, string[]>): FoundationStatusService[] {
  return (Object.entries(dependencyLabels) as [DependencyKey, string][]).map(([key, label]) => {
    const message = errors?.[key]?.[0]
    return service(key, label, message ? 'down' : 'up', message ?? 'Connected')
  })
}

function hasDependencyErrors(
  errors?: Record<string, string[]>,
): errors is Record<string, string[]> {
  return Boolean(errors && Object.keys(errors).some((key) => key in dependencyLabels))
}

export async function loadFoundationStatus(
  options: LoadFoundationStatusOptions,
): Promise<FoundationStatus> {
  const client = createApiClient(options)
  const checkedAt = new Date().toISOString()

  const [metadataSettlement, readinessSettlement] = await Promise.allSettled([
    client.GET('/api/v1/meta', { cache: 'no-store' }),
    client.GET('/api/v1/health/ready', { cache: 'no-store' }),
  ])
  const metadataResult = metadataSettlement.status === 'fulfilled' ? metadataSettlement.value : null
  const readinessResult =
    readinessSettlement.status === 'fulfilled' ? readinessSettlement.value : null
  const metadata = metadataResult?.data
  const readiness = readinessResult?.data
  const api = service(
    'api',
    'API',
    metadata ? 'up' : 'down',
    metadata ? `v${metadata.version}` : 'Unavailable',
  )
  const readinessErrors = readinessResult?.error?.errors
  const dependencies = readiness
    ? (Object.entries(dependencyLabels) as [DependencyKey, string][]).map(([key, label]) => {
        const check = readiness.checks[key]
        return service(
          key,
          label,
          check.status,
          check.latencyMs === undefined ? (check.message ?? 'Connected') : `${check.latencyMs} ms`,
        )
      })
    : hasDependencyErrors(readinessErrors)
      ? dependenciesFromProblem(readinessErrors)
      : unknownDependencies()
  const services = [service('web', 'Web', 'up', 'Server-rendered'), api, ...dependencies]

  return {
    overall: services.every((item) => item.status === 'up') ? 'ready' : 'degraded',
    ...(metadata ? { apiVersion: metadata.version } : {}),
    checkedAt,
    services,
  }
}
