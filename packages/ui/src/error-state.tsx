import type { ReactNode } from 'react'
import { Button } from './button'

export type ErrorStateProps = {
  actionHref: string
  actionLabel: string
  children: ReactNode
  title: string
}

export function ErrorState({ actionHref, actionLabel, children, title }: ErrorStateProps) {
  return (
    <section className="error-state" role="alert">
      <p className="error-state__eyebrow">Record interrupted</p>
      <h2>{title}</h2>
      <div className="error-state__detail">{children}</div>
      <Button asChild variant="outline">
        <a href={actionHref}>{actionLabel}</a>
      </Button>
    </section>
  )
}
