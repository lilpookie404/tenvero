'use client'

import { useState, type FormEvent } from 'react'

export default function SignInPage() {
  const [message, setMessage] = useState<string | null>(null)

  async function requestLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')
    const response = await fetch('/api/auth/magic-links', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    setMessage(response.ok ? 'Check your email for a secure sign-in link.' : 'Enter a valid email.')
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em]">Sign in privately</h1>
      <p className="mt-3 text-[var(--muted-ink)]">We will send a one-time sign-in link to your email.</p>
      <form className="mt-8 space-y-4" onSubmit={(event) => void requestLink(event)}>
        <label className="block" htmlFor="email">Email address</label>
        <input className="w-full rounded border border-black/20 px-3 py-2" id="email" name="email" required type="email" />
        <button className="rounded bg-[var(--juniper)] px-4 py-2 text-white" type="submit">Send sign-in link</button>
      </form>
      {message ? <p aria-live="polite" className="mt-4 text-[var(--muted-ink)]">{message}</p> : null}
    </main>
  )
}
