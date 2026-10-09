import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Badge } from './badge'
import { Button } from './button'
import { ErrorState } from './error-state'
import { ServiceStatus } from './service-status'

describe('shared UI foundation', () => {
  it('gives buttons a visible keyboard-focus treatment', () => {
    const markup = renderToStaticMarkup(<Button>Check again</Button>)
    expect(markup).toContain('focus-visible:')
  })

  it('renders status primitives with accessible text', () => {
    const badge = renderToStaticMarkup(<Badge tone="ready">Ready</Badge>)
    const service = renderToStaticMarkup(
      <ServiceStatus detail="12 ms" index="03" label="Database" status="up" />,
    )

    expect(badge).toContain('Ready')
    expect(service).toContain('Database')
    expect(service).toContain('Operational')
  })

  it('announces error states and provides a recovery action', () => {
    const markup = renderToStaticMarkup(
      <ErrorState actionHref="/" actionLabel="Check again" title="The API is unavailable">
        Start the local platform services and retry.
      </ErrorState>,
    )

    expect(markup).toContain('role="alert"')
    expect(markup).toContain('Check again')
  })
})
