import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <h1 className="mt-5 max-w-3xl text-5xl leading-none font-medium tracking-[-0.06em] sm:text-7xl">
        One tenancy. One private workspace.
      </h1>
      <p className="mt-8 max-w-xl text-lg leading-8 text-[var(--muted-ink)]">
        A shared record for owners and tenants, built with privacy and clear consent from the
        beginning.
      </p>
      <Link className="mt-8 w-fit rounded bg-[var(--juniper)] px-4 py-2 text-white" href="/auth/sign-in">
        Sign in
      </Link>
    </main>
  )
}
