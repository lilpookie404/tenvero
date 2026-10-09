import type { DependencyCheck } from '@tenvero/contracts'

export interface DependencyProbe {
  check(): Promise<void>
}

export async function measureProbe(
  probe: DependencyProbe,
  unavailableMessage: string,
): Promise<DependencyCheck> {
  const startedAt = performance.now()

  try {
    await probe.check()
    return { status: 'up', latencyMs: Math.max(0, Math.round(performance.now() - startedAt)) }
  } catch {
    return {
      status: 'down',
      latencyMs: Math.max(0, Math.round(performance.now() - startedAt)),
      message: unavailableMessage,
    }
  }
}
