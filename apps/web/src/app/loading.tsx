export default function Loading() {
  return (
    <main
      className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16"
      aria-busy="true"
      aria-live="polite"
    >
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <p className="mt-5 text-lg text-[var(--muted-ink)]">Loading your workspace…</p>
    </main>
  )
}
