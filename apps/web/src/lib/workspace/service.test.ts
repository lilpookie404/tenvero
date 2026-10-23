import { describe, expect, it, vi } from 'vitest'
import { createWorkspaceService } from './service'

const owner = { accountId: '00000000-0000-4000-8000-000000000001', email: 'owner@example.com' }
const tenant = { accountId: '00000000-0000-4000-8000-000000000002', email: 'tenant@example.com' }
const propertyId = '00000000-0000-4000-8000-000000000010'
const tenancyId = '00000000-0000-4000-8000-000000000020'

function createDatabase() {
  const property = { create: vi.fn(), findFirst: vi.fn() }
  const tenancy = { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn() }
  const tenancyInvitation = { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() }
  const tenancyMember = { create: vi.fn() }
  const database = {
    property,
    tenancy,
    tenancyInvitation,
    tenancyMember,
    $transaction: vi.fn(async (operation: (transaction: typeof database) => Promise<unknown>) =>
      operation(database),
    ),
  }
  return database
}

describe('workspace service', () => {
  it('denies a tenant from creating a tenancy for another owner property', async () => {
    const database = createDatabase()
    database.property.findFirst.mockResolvedValue(null)
    const service = createWorkspaceService({ database: database as never })

    await expect(service.createTenancy(tenant, propertyId)).rejects.toThrow('Not found')
    expect(database.tenancy.create).not.toHaveBeenCalled()
  })

  it('accepts an invitation only for its recipient and creates one membership', async () => {
    const database = createDatabase()
    database.tenancyInvitation.findFirst.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000030',
      tenancyId,
      recipientEmail: tenant.email,
      expiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
      revokedAt: null,
    })
    database.tenancyInvitation.updateMany.mockResolvedValue({ count: 1 })
    const service = createWorkspaceService({ database: database as never })

    await expect(
      service.acceptInvitation(tenant, '00000000-0000-4000-8000-000000000030'),
    ).resolves.toBe('accepted')
    expect(database.tenancyMember.create).toHaveBeenCalledWith({
      data: { tenancyId, accountId: tenant.accountId },
    })
  })

  it('rejects an expired invitation without creating a membership', async () => {
    const database = createDatabase()
    database.tenancyInvitation.findFirst.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000031',
      tenancyId,
      recipientEmail: tenant.email,
      expiresAt: new Date(Date.now() - 1),
      acceptedAt: null,
      revokedAt: null,
    })
    const service = createWorkspaceService({ database: database as never })

    await expect(
      service.acceptInvitation(tenant, '00000000-0000-4000-8000-000000000031'),
    ).rejects.toThrow('Not found')
    expect(database.tenancyMember.create).not.toHaveBeenCalled()
  })

  it('denies invitation acceptance by a different email address', async () => {
    const database = createDatabase()
    database.tenancyInvitation.findFirst.mockResolvedValue(null)
    const service = createWorkspaceService({ database: database as never })

    await expect(
      service.acceptInvitation(owner, '00000000-0000-4000-8000-000000000031'),
    ).rejects.toThrow('Not found')
    expect(database.tenancyInvitation.updateMany).not.toHaveBeenCalled()
  })

  it('treats a concurrent second acceptance as already accepted', async () => {
    const database = createDatabase()
    database.tenancyInvitation.findFirst.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000032',
      tenancyId,
      recipientEmail: tenant.email,
      expiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
      revokedAt: null,
    })
    database.tenancyInvitation.updateMany.mockResolvedValue({ count: 0 })
    const service = createWorkspaceService({ database: database as never })

    await expect(
      service.acceptInvitation(tenant, '00000000-0000-4000-8000-000000000032'),
    ).resolves.toBe('already-accepted')
    expect(database.tenancyMember.create).not.toHaveBeenCalled()
  })

  it('allows only the owner to revoke a pending invitation', async () => {
    const database = createDatabase()
    database.tenancyInvitation.findFirst.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000033',
    })
    database.tenancyInvitation.updateMany.mockResolvedValue({ count: 1 })
    const service = createWorkspaceService({ database: database as never })

    await service.revokeInvitation(owner, '00000000-0000-4000-8000-000000000033')

    expect(database.tenancyInvitation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: '00000000-0000-4000-8000-000000000033', acceptedAt: null, revokedAt: null },
      }),
    )
  })

  it('revokes an expired invitation before resending it to the same recipient', async () => {
    const database = createDatabase()
    database.tenancy.findFirst.mockResolvedValue({ id: tenancyId })
    database.tenancyInvitation.create.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000034',
    })
    const service = createWorkspaceService({ database: database as never })

    await service.inviteTenant(owner, tenancyId, tenant.email)

    const update = database.tenancyInvitation.updateMany.mock.calls[0]?.[0] as {
      where: { tenancyId: string; recipientEmail: string; acceptedAt: null; revokedAt: null }
    }
    expect(update.where).toMatchObject({
      tenancyId,
      recipientEmail: tenant.email,
      acceptedAt: null,
      revokedAt: null,
    })
  })

  it('omits invitation and email data from a tenant workspace', async () => {
    const database = createDatabase()
    database.tenancy.findMany.mockResolvedValue([
      {
        id: tenancyId,
        status: 'ACTIVE',
        property: {
          id: propertyId,
          address: '12 Park Street',
          ownerId: owner.accountId,
          owner: { id: owner.accountId, email: owner.email, displayName: 'Priya Owner' },
        },
        members: [
          { account: { id: tenant.accountId, email: tenant.email, displayName: 'Tara Tenant' } },
        ],
        invitations: [
          {
            id: '00000000-0000-4000-8000-000000000040',
            recipientEmail: 'other@example.com',
            acceptedAt: null,
            revokedAt: null,
          },
        ],
      },
    ])
    const service = createWorkspaceService({ database: database as never })

    await expect(service.getWorkspace(tenant)).resolves.toEqual([
      {
        role: 'TENANT',
        property: { id: propertyId, address: '12 Park Street' },
        tenancy: { id: tenancyId, status: 'ACTIVE' },
        owner: { accountId: owner.accountId, displayName: 'Priya Owner' },
        tenants: [{ accountId: tenant.accountId, displayName: 'Tara Tenant' }],
      },
    ])
  })
})
