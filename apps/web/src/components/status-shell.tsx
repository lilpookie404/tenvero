import { Badge, Button, ServiceStatus, type ServiceState } from '@tenvero/ui'
import Link from 'next/link'

export type FoundationStatusService = {
  key: 'web' | 'api' | 'database' | 'redis' | 'objectStorage' | 'smtp' | 'malwareScanner'
  label: string
  status: ServiceState
  detail: string
}

export type FoundationStatus = {
  overall: 'ready' | 'degraded'
  apiVersion?: string
  checkedAt: string
  services: FoundationStatusService[]
}

function formattedCheckTime(checkedAt: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(checkedAt))
}

export function StatusShell({ status }: { status: FoundationStatus }) {
  const isReady = status.overall === 'ready'
  const operationalCount = status.services.filter((service) => service.status === 'up').length

  return (
    <main className="foundation-shell">
      <header className="site-header">
        <Link aria-label="Tenvero foundation status" className="wordmark" href="/">
          <span aria-hidden="true" className="wordmark__key">
            T
          </span>
          <span>Tenvero</span>
        </Link>
        <p>Foundation docket · platform status</p>
      </header>

      <section className="foundation-grid" aria-labelledby="foundation-title">
        <article className="foundation-intro">
          <Badge tone={isReady ? 'ready' : 'degraded'}>
            <span aria-hidden="true" className="badge-signal" />
            {isReady ? 'Foundation ready' : 'Foundation degraded'}
          </Badge>

          <div className="foundation-heading">
            <p className="eyebrow">Tenancy infrastructure · record 0001</p>
            <h1 id="foundation-title">One tenancy. Two sides. One trusted record.</h1>
            <p className="foundation-lede">
              Tenvero keeps rent, repairs, access, evidence, and settlement in one factual history.
              This page checks the route that will carry that record.
            </p>
          </div>

          <div className="verdict" data-state={status.overall}>
            <p className="verdict__label">Current finding</p>
            <h2>{isReady ? 'All systems aligned' : 'The record needs attention'}</h2>
            <p>
              {isReady
                ? `${operationalCount} of ${status.services.length} services answered in sequence.`
                : `${operationalCount} of ${status.services.length} services are operational. Review the interrupted entries.`}
            </p>
            {!isReady ? (
              <Button asChild variant="outline">
                <Link href="/">Check again</Link>
              </Button>
            ) : null}
          </div>

          <dl className="docket-meta">
            <div>
              <dt>Checked</dt>
              <dd>{formattedCheckTime(status.checkedAt)} IST</dd>
            </div>
            <div>
              <dt>API build</dt>
              <dd>{status.apiVersion ? `v${status.apiVersion}` : 'Unavailable'}</dd>
            </div>
            <div>
              <dt>Region plan</dt>
              <dd>ap-south-1</dd>
            </div>
          </dl>
        </article>

        <section className="record-route" aria-labelledby="record-route-title">
          <div className="record-route__header">
            <div>
              <p className="eyebrow">Live dependency route</p>
              <h2 id="record-route-title">Shared-record spine</h2>
            </div>
            <span className="route-count">
              {operationalCount}/{status.services.length}
            </span>
          </div>

          <ol className="record-spine">
            {status.services.map((item, index) => (
              <li key={item.key}>
                <ServiceStatus
                  detail={item.detail}
                  index={String(index + 1).padStart(2, '0')}
                  label={item.label}
                  status={item.status}
                />
              </li>
            ))}
          </ol>

          <p className="record-route__note">
            Each node is checked independently. A failed node never hides the state of the others.
          </p>
        </section>
      </section>

      <footer className="site-footer">
        <p>Private by default. Bilateral by design. Append-only where it matters.</p>
        <Link href="/api/health">Web health</Link>
      </footer>
    </main>
  )
}
