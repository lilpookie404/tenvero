import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '../../lib/auth/current-user'
import { createApplicationDatabase } from '../../lib/database'
import { createWorkspaceService } from '../../lib/workspace/service'
import { inviteTenant } from './actions'

export default async function WorkspacePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/sign-in')
  if (!user.displayName) redirect('/auth/profile')

  const database = createApplicationDatabase()
  try {
    const workspaces = await createWorkspaceService({ database }).getWorkspace(user)
    const isOwner = workspaces.some((workspace) => workspace.role === 'OWNER')

    return (
      <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
        <p className="font-mono text-xs tracking-[0.16em] text-[var(--juniper)] uppercase">Tenvero</p>
        <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em]">Your workspace</h1>
        {workspaces.length === 0 ? (
          <section className="mt-10 rounded-2xl border border-black/10 bg-white p-6">
            <p>You do not have a tenancy yet.</p>
            <Link className="mt-4 inline-block underline" href="/properties/new">
              Set up a property
            </Link>
          </section>
        ) : (
          <div className="mt-10 space-y-6">
            {workspaces.map((workspace) => (
              <section className="rounded-2xl border border-black/10 bg-white p-6" key={workspace.tenancy.id}>
                <p className="font-mono text-xs uppercase">{workspace.tenancy.status}</p>
                <h2 className="mt-2 text-2xl font-medium">{workspace.property.address}</h2>
                <p className="mt-3 text-[var(--muted-ink)]">Owner: {workspace.owner.displayName}</p>
                <p className="mt-2 text-[var(--muted-ink)]">
                  Tenants: {workspace.tenants.map((tenant) => tenant.displayName).join(', ') || 'None yet'}
                </p>
                {workspace.role === 'OWNER' ? (
                  <div className="mt-6 border-t border-black/10 pt-5">
                    <h3 className="font-medium">Invitations</h3>
                    <ul className="mt-2 space-y-1">
                      {workspace.invitations.map((invitation) => (
                        <li key={invitation.id}>
                          {invitation.recipientEmail} · {invitation.status.toLowerCase()} ·{' '}
                          <Link className="underline" href={`/invitations/${invitation.id}`}>
                            Open invitation
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <form action={inviteTenant.bind(null, workspace.tenancy.id)} className="mt-4 flex gap-2">
                      <label className="sr-only" htmlFor={`recipient-${workspace.tenancy.id}`}>
                        Tenant email
                      </label>
                      <input
                        className="min-w-0 flex-1 rounded border border-black/20 px-3 py-2"
                        id={`recipient-${workspace.tenancy.id}`}
                        name="recipientEmail"
                        placeholder="tenant@example.com"
                        required
                        type="email"
                      />
                      <button className="rounded bg-[var(--juniper)] px-4 py-2 text-white" type="submit">
                        Invite tenant
                      </button>
                    </form>
                  </div>
                ) : null}
              </section>
            ))}
          </div>
        )}
        {isOwner ? <Link className="mt-8 inline-block underline" href="/properties/new">Add another property</Link> : null}
      </main>
    )
  } finally {
    await database.$disconnect()
  }
}
