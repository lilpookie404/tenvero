import { z } from 'zod'

const IdentifierSchema = z.uuid()
const DisplayNameSchema = z.string().min(1).max(80)
const ParticipantSchema = z
  .object({
    accountId: IdentifierSchema,
    displayName: DisplayNameSchema,
  })
  .strict()

export const WorkspaceRoleSchema = z.enum(['OWNER', 'TENANT'])

export const PropertyCreateSchema = z
  .object({
    address: z.string().trim().min(1).max(500),
  })
  .strict()

export const TenancyCreateSchema = z
  .object({
    propertyId: IdentifierSchema,
  })
  .strict()

export const InvitationCreateSchema = z
  .object({
    recipientEmail: z.string().trim().toLowerCase().email(),
  })
  .strict()

const WorkspaceBaseSchema = z
  .object({
    property: z
      .object({
        id: IdentifierSchema,
        address: z.string().min(1).max(500),
      })
      .strict(),
    tenancy: z
      .object({
        id: IdentifierSchema,
        status: z.literal('ACTIVE'),
      })
      .strict(),
    owner: ParticipantSchema,
    tenants: z.array(ParticipantSchema),
  })
  .strict()

const InvitationSummarySchema = z
  .object({
    id: IdentifierSchema,
    recipientEmail: z.string().email(),
    status: z.enum(['PENDING', 'REVOKED', 'ACCEPTED']),
  })
  .strict()

export const WorkspaceSummarySchema = z.discriminatedUnion('role', [
  WorkspaceBaseSchema.extend({
    role: z.literal('OWNER'),
    invitations: z.array(InvitationSummarySchema),
  }),
  WorkspaceBaseSchema.extend({
    role: z.literal('TENANT'),
  }),
])

export type WorkspaceRole = z.infer<typeof WorkspaceRoleSchema>
export type PropertyCreate = z.infer<typeof PropertyCreateSchema>
export type TenancyCreate = z.infer<typeof TenancyCreateSchema>
export type InvitationCreate = z.infer<typeof InvitationCreateSchema>
export type WorkspaceSummary = z.infer<typeof WorkspaceSummarySchema>
