import { z } from 'zod'

const WebEnvironmentSchema = z
  .object({
    API_INTERNAL_URL: z.url(),
    APP_ORIGIN: z.url(),
    NEXT_PUBLIC_APP_ENV: z.enum(['local', 'test', 'staging', 'production']).default('local'),
  })
  .readonly()

export type WebEnvironment = z.infer<typeof WebEnvironmentSchema>

export function parseWebEnv(source: Record<string, string | undefined>): WebEnvironment {
  const result = WebEnvironmentSchema.safeParse(source)

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    throw new Error(`Invalid web environment: ${issues}`)
  }

  return result.data
}
