import { cn } from './utils'

export type ServiceState = 'up' | 'down' | 'unknown'

const stateLabel: Record<ServiceState, string> = {
  up: 'Operational',
  down: 'Unavailable',
  unknown: 'Not checked',
}

export type ServiceStatusProps = {
  className?: string
  detail?: string
  index: string
  label: string
  status: ServiceState
}

export function ServiceStatus({ className, detail, index, label, status }: ServiceStatusProps) {
  return (
    <div className={cn('service-status', className)} data-state={status} data-slot="service-status">
      <span aria-hidden="true" className="service-status__index">
        {index}
      </span>
      <span aria-hidden="true" className="service-status__node" />
      <span className="service-status__name">{label}</span>
      <span className="service-status__state">
        <span aria-hidden="true" className="service-status__signal" />
        {stateLabel[status]}
      </span>
      {detail ? <span className="service-status__detail">{detail}</span> : null}
    </div>
  )
}
