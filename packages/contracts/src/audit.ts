import { z } from 'zod'

export type AuditEventType = `${string}.${string}`

export const AuditEventTypeSchema = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/)
  .transform((value) => value as AuditEventType)

export const AuditActorTypeSchema = z.enum(['SYSTEM', 'USER', 'ADMIN', 'JOB'])
export const AuditAudienceSchema = z.enum(['INTERNAL', 'RESOURCE_PARTICIPANTS', 'ACTOR_ONLY'])

export const AuditEventDraftSchema = z
  .object({
    eventType: AuditEventTypeSchema,
    actorType: AuditActorTypeSchema,
    actorId: z.uuid().optional(),
    resourceType: z.string().min(1).max(80),
    resourceId: z.string().min(1).max(160),
    audience: AuditAudienceSchema,
    metadata: z.record(z.string(), z.unknown()),
  })
  .strict()

export type AuditEventDraft = z.infer<typeof AuditEventDraftSchema>
