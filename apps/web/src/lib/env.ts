import { z } from 'zod'

const AppEnvironmentSchema = z
  .object({
    APP_ORIGIN: z.url(),
    DATABASE_URL: z.string().startsWith('postgresql://'),
    MAIL_FROM: z.email(),
    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().int().min(1).max(65_535),
    AUTH_RATE_LIMIT_SECRET: z.string().min(32),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
  })
  .readonly()

export type AppEnvironment = z.infer<typeof AppEnvironmentSchema>

export function parseAppEnv(source: Record<string, string | undefined>): AppEnvironment {
  const result = AppEnvironmentSchema.safeParse(source)

  if (!result.success) {
    throw new Error(
      `Invalid application environment: ${result.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')}`,
    )
  }

  return result.data
}
