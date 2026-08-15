import { z } from 'zod'

export const ProblemDetailsSchema = z
  .object({
    type: z.string().min(1),
    title: z.string().min(1),
    status: z.number().int().min(400).max(599),
    code: z.string().regex(/^[A-Z][A-Z0-9_]*$/),
    detail: z.string().min(1).optional(),
    instance: z.string().startsWith('/').optional(),
    requestId: z
      .string()
      .min(1)
      .max(128)
      .regex(/^[A-Za-z0-9._-]+$/),
    timestamp: z.iso.datetime({ offset: true }),
    errors: z.record(z.string(), z.array(z.string().min(1))).optional(),
  })
  .strict()

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>
