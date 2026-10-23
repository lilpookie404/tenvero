import type { TenveroDatabase } from '@tenvero/database'
import { requireOwnedProperty, requireOwnedTenancy, type WorkspaceActor } from './policy'

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000

export function createWorkspaceService({ database }: { database: TenveroDatabase }) {
  return {
    async createProperty(actor: WorkspaceActor, address: string) {
      return database.property.create({
        data: { ownerId: actor.accountId, address: address.trim() },
      })
    },
    async createTenancy(actor: WorkspaceActor, propertyId: string) {
      await requireOwnedProperty(database, actor, propertyId)
      return database.tenancy.create({ data: { propertyId, status: 'ACTIVE' } })
    },
    async inviteTenant(actor: WorkspaceActor, tenancyId: string, recipientEmail: string) {
      await requireOwnedTenancy(database, actor, tenancyId)
      const normalizedEmail = recipientEmail.trim().toLowerCase()
      return database.$transaction(async (transaction) => {
        await transaction.tenancyInvitation.updateMany({
          where: {
            tenancyId,
            recipientEmail: normalizedEmail,
            acceptedAt: null,
            revokedAt: null,
            expiresAt: { lt: new Date() },
          },
          data: { revokedAt: new Date() },
        })
        return transaction.tenancyInvitation.create({
          data: {
            tenancyId,
            recipientEmail: normalizedEmail,
            expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
          },
        })
      })
    },
    async revokeInvitation(actor: WorkspaceActor, invitationId: string) {
      const invitation = await database.tenancyInvitation.findFirst({
        where: { id: invitationId, tenancy: { property: { ownerId: actor.accountId } } },
      })
      if (!invitation) throw new Error('Not found')
      await database.tenancyInvitation.updateMany({
        where: { id: invitation.id, acceptedAt: null, revokedAt: null },
        data: { revokedAt: new Date() },
      })
    },
    async acceptInvitation(actor: WorkspaceActor, invitationId: string) {
      return database.$transaction(async (transaction) => {
        const invitation = await transaction.tenancyInvitation.findFirst({
          where: { id: invitationId, recipientEmail: actor.email },
        })
        if (!invitation || invitation.expiresAt <= new Date() || invitation.revokedAt) {
          throw new Error('Not found')
        }
        const accepted = await transaction.tenancyInvitation.updateMany({
          where: { id: invitation.id, acceptedAt: null, revokedAt: null },
          data: { acceptedAt: new Date() },
        })
        if (accepted.count === 0) return 'already-accepted' as const
        await transaction.tenancyMember.create({
          data: { tenancyId: invitation.tenancyId, accountId: actor.accountId },
        })
        return 'accepted' as const
      })
    },
    async getWorkspace(actor: WorkspaceActor) {
      const tenancies = await database.tenancy.findMany({
        where: {
          OR: [
            { property: { ownerId: actor.accountId } },
            { members: { some: { accountId: actor.accountId } } },
          ],
        },
        include: {
          property: { include: { owner: true } },
          members: { include: { account: true } },
          invitations: true,
        },
      })
      return tenancies.map((tenancy) => {
        const workspace = {
          property: { id: tenancy.property.id, address: tenancy.property.address },
          tenancy: { id: tenancy.id, status: tenancy.status },
          owner: {
            accountId: tenancy.property.owner.id,
            displayName: tenancy.property.owner.displayName ?? 'Owner',
          },
          tenants: tenancy.members
            .filter((member) => member.accountId !== tenancy.property.ownerId)
            .map((member) => ({
              accountId: member.account.id,
              displayName: member.account.displayName ?? 'Tenant',
            })),
        }
        if (tenancy.property.ownerId !== actor.accountId)
          return { role: 'TENANT' as const, ...workspace }
        return {
          role: 'OWNER' as const,
          ...workspace,
          invitations: tenancy.invitations.map((invitation) => ({
            id: invitation.id,
            recipientEmail: invitation.recipientEmail,
            status: invitation.revokedAt
              ? 'REVOKED'
              : invitation.acceptedAt
                ? 'ACCEPTED'
                : 'PENDING',
          })),
        }
      })
    },
  }
}
