import { redirect } from 'next/navigation'
import { getCurrentUser } from '../../../lib/auth/current-user'
import { createPropertyAndTenancy } from '../../workspace/actions'

export default async function NewPropertyPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/sign-in')
  if (!user.displayName) redirect('/auth/profile')

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em]">Set up a tenancy</h1>
      <p className="mt-3 text-[var(--muted-ink)]">Add the property address to create its active tenancy.</p>
      <form action={createPropertyAndTenancy} className="mt-8 space-y-4">
        <label className="block" htmlFor="address">Property address</label>
        <textarea className="w-full rounded border border-black/20 px-3 py-2" id="address" maxLength={500} name="address" required rows={3} />
        <button className="rounded bg-[var(--juniper)] px-4 py-2 text-white" type="submit">Create workspace</button>
      </form>
    </main>
  )
}
