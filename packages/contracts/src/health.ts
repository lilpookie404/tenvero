import { z } from 'zod'

export const RuntimeEnvironmentSchema = z.enum(['development', 'test', 'staging', 'production'])

export const ServiceMetadataSchema = z
  .object({
    name: z.string().min(1),
    product: z.literal('Tenvero'),
    version: z.string().min(1),
    environment: RuntimeEnvironmentSchema,
    node: z.string().min(1),
  })
  .strict()

export const DependencyCheckSchema = z
  .object({
    status: z.enum(['up', 'down']),
    latencyMs: z.number().nonnegative().optional(),
    message: z.string().min(1).optional(),
  })
  .strict()

export const ReadinessResponseSchema = z
  .object({
    status: z.enum(['ready', 'unready']),
    checks: z
      .object({
        database: DependencyCheckSchema,
        redis: DependencyCheckSchema,
        objectStorage: DependencyCheckSchema,
        smtp: DependencyCheckSchema,
        malwareScanner: DependencyCheckSchema,
      })
      .strict(),
  })
  .strict()

export type RuntimeEnvironment = z.infer<typeof RuntimeEnvironmentSchema>
export type ServiceMetadata = z.infer<typeof ServiceMetadataSchema>
export type DependencyCheck = z.infer<typeof DependencyCheckSchema>
export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>
