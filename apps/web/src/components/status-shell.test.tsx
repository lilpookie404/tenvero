import { readFile } from 'node:fs/promises'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Loading from '../app/loading'
import { StatusShell, type FoundationStatus } from './status-shell'

const readyStatus: FoundationStatus = {
  overall: 'ready',
  apiVersion: '0.0.0-local',
  checkedAt: '2026-08-15T06:55:44.456Z',
  services: [
    { key: 'web', label: 'Web', status: 'up', detail: 'Server-rendered' },
    { key: 'api', label: 'API', status: 'up', detail: 'v0.0.0-local' },
    { key: 'database', label: 'Database', status: 'up', detail: '101 ms' },
    { key: 'redis', label: 'Cache', status: 'up', detail: '94 ms' },
    { key: 'objectStorage', label: 'Storage', status: 'up', detail: '93 ms' },
    { key: 'smtp', label: 'Email', status: 'up', detail: '86 ms' },
    { key: 'malwareScanner', label: 'Scanner', status: 'up', detail: '82 ms' },
  ],
}

describe('Tenvero foundation shell', () => {
  it('renders a ready shared-record spine', () => {
    const markup = renderToStaticMarkup(<StatusShell status={readyStatus} />)

    expect(markup).toContain('One tenancy. Two sides. One trusted record.')
    expect(markup).toContain('All systems aligned')
    expect(markup).toContain('Shared-record spine')
    expect(markup).toContain('Scanner')
  })

  it('renders a degraded state with clear recovery guidance', () => {
    const markup = renderToStaticMarkup(
      <StatusShell
        status={{
          ...readyStatus,
          overall: 'degraded',
          services: readyStatus.services.map((service) =>
            service.key === 'redis'
              ? { ...service, status: 'down', detail: 'Unavailable' }
              : service,
          ),
        }}
      />,
    )

    expect(markup).toContain('The record needs attention')
    expect(markup).toContain('Check again')
  })

  it('designs loading, reduced-motion, keyboard, and mobile states', async () => {
    expect(renderToStaticMarkup(<Loading />)).toContain('Checking the shared record')

    const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('@media (max-width: 760px)')
    expect(css).toContain(':focus-visible')
    expect(css).toContain('outline: 3px solid var(--juniper)')
    expect(css).not.toContain('gradient(')
  })
})
