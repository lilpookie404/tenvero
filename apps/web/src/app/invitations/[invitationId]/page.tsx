import { acceptInvitation } from '../../workspace/actions'

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ invitationId: string }>
}) {
  const { invitationId } = await params
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
      <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em]">Join this tenancy</h1>
      <p className="mt-3 text-[var(--muted-ink)]">Continue to accept this invitation with your signed-in email.</p>
      <form action={acceptInvitation.bind(null, invitationId)} className="mt-8">
        <button className="rounded bg-[var(--juniper)] px-4 py-2 text-white" type="submit">Accept invitation</button>
      </form>
    </main>
  )
}
