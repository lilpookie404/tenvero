'use client'

import Link from 'next/link'

export default function Error() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-5xl">
        Something went wrong.
      </h1>
      <p className="mt-5 max-w-xl text-lg leading-8 text-[var(--muted-ink)]">
        Please try again. If the problem continues, return later while we investigate.
      </p>
      <Link
        className="mt-8 w-fit border border-[var(--juniper)] px-4 py-2 text-sm text-[var(--juniper)]"
        href="/"
      >
        Return home
      </Link>
    </main>
  )
}
