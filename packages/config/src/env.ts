import { z } from 'zod'

const ApiEnvironmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    APP_VERSION: z.string().min(1).default('0.0.0-local'),
    DATABASE_URL: z.string().startsWith('postgresql://'),
    REDIS_URL: z.string().startsWith('redis://'),
    S3_ENDPOINT: z.url(),
    S3_REGION: z.string().min(1),
    S3_BUCKET: z.string().min(3),
    S3_ACCESS_KEY: z.string().min(1),
    S3_SECRET_KEY: z.string().min(8),
    SMTP_HOST: z.string().min(1),
    SMTP_PORT: z.coerce.number().int().min(1).max(65_535),
    CLAMAV_HOST: z.string().min(1),
    CLAMAV_PORT: z.coerce.number().int().min(1).max(65_535),
    WEB_ORIGIN: z.url(),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  })
  .readonly()

const WebEnvironmentSchema = z
  .object({
    API_INTERNAL_URL: z.url(),
    APP_ORIGIN: z.url(),
    NEXT_PUBLIC_APP_ENV: z.enum(['local', 'staging', 'production']).default('local'),
  })
  .readonly()

export type ApiEnvironment = z.infer<typeof ApiEnvironmentSchema>
export type WebEnvironment = z.infer<typeof WebEnvironmentSchema>

function formatEnvironmentError(result: z.ZodError): string {
  return result.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')
}

export function parseApiEnv(source: Record<string, string | undefined>): ApiEnvironment {
  const result = ApiEnvironmentSchema.safeParse(source)

  if (!result.success) {
    throw new Error(`Invalid API environment: ${formatEnvironmentError(result.error)}`)
  }

  return result.data
}

export function parseWebEnv(source: Record<string, string | undefined>): WebEnvironment {
  const result = WebEnvironmentSchema.safeParse(source)

  if (!result.success) {
    throw new Error(`Invalid web environment: ${formatEnvironmentError(result.error)}`)
  }

  return result.data
}
