'use client'

import { ErrorState } from '@tenvero/ui'

export default function Error() {
  return (
    <main className="foundation-shell error-shell">
      <ErrorState actionHref="/" actionLabel="Check again" title="The foundation check stopped">
        Tenvero could not finish reading the local platform state. Confirm the API and dependency
        containers are running, then check again.
      </ErrorState>
    </main>
  )
}
