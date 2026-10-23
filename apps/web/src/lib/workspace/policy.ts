import type { TenveroDatabase } from '@tenvero/database'

export type WorkspaceActor = { accountId: string; email: string }

export async function requireOwnedProperty(
  database: TenveroDatabase,
  actor: WorkspaceActor,
  propertyId: string,
) {
  const property = await database.property.findFirst({
    where: { id: propertyId, ownerId: actor.accountId },
  })
  if (!property) throw new Error('Not found')
  return property
}

export async function requireOwnedTenancy(
  database: TenveroDatabase,
  actor: WorkspaceActor,
  tenancyId: string,
) {
  const tenancy = await database.tenancy.findFirst({
    where: { id: tenancyId, property: { ownerId: actor.accountId } },
  })
  if (!tenancy) throw new Error('Not found')
  return tenancy
}
