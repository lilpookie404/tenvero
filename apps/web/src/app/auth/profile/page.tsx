import { redirect } from 'next/navigation'
import { getCurrentUser } from '../../../lib/auth/current-user'
import { completeProfile } from '../../workspace/actions'

export default async function ProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/sign-in')
  if (user.displayName) redirect('/workspace')

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em]">What should we call you?</h1>
      <form action={completeProfile} className="mt-8 space-y-4">
        <label className="block" htmlFor="display-name">Display name</label>
        <input
          className="w-full rounded border border-black/20 px-3 py-2"
          id="display-name"
          maxLength={80}
          name="displayName"
          required
        />
        <button className="rounded bg-[var(--juniper)] px-4 py-2 text-white" type="submit">Continue</button>
      </form>
    </main>
  )
}
