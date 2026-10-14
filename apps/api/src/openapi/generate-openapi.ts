import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { configureApplication, createApplication } from '../bootstrap.js'

const localEnvironment = {
  NODE_ENV: 'development',
  PORT: '4000',
  APP_VERSION: '0.0.0-local',
  DATABASE_URL: 'postgresql://tenvero:local@127.0.0.1:5432/tenvero',
  REDIS_URL: 'redis://127.0.0.1:6379',
  S3_ENDPOINT: 'http://127.0.0.1:9000',
  S3_REGION: 'ap-south-1',
  S3_BUCKET: 'tenvero-local-private',
  S3_ACCESS_KEY: 'tenvero-local',
  S3_SECRET_KEY: 'tenvero-local-secret',
  SMTP_HOST: '127.0.0.1',
  SMTP_PORT: '1025',
  CLAMAV_HOST: '127.0.0.1',
  CLAMAV_PORT: '3310',
  WEB_ORIGIN: 'http://localhost:3000',
  MAIL_FROM: 'noreply@tenvero.local',
  LOG_LEVEL: 'fatal',
} as const

for (const [name, value] of Object.entries(localEnvironment)) {
  process.env[name] ??= value
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => [key, sortKeys(nested)]),
  )
}

const app = await createApplication()
const document = configureApplication(app)
const sourceDirectory = dirname(fileURLToPath(import.meta.url))
const outputPath = resolve(sourceDirectory, '../../../../packages/api-client/openapi/openapi.json')
await mkdir(dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(sortKeys(document), null, 2)}\n`, 'utf8')
await app.close()
