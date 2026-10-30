'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { readMagicLinkToken } from './token-fragment'

export default function ConsumeMagicLinkPage() {
  const router = useRouter()
  const [message, setMessage] = useState('Signing you in…')

  useEffect(() => {
    const token = readMagicLinkToken(window.location.hash)
    window.history.replaceState(null, '', '/auth/consume')
    void fetch('/api/auth/consume', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: token ?? '' }),
    }).then((response) => {
      if (response.ok) router.replace('/workspace')
      else setMessage('This sign-in link is invalid or expired.')
    })
  }, [router])

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <p aria-live="polite" className="mt-5 text-xl">{message}</p>
    </main>
  )
}
