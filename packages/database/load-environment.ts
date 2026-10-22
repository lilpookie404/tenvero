import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const rootEnvironmentFile = fileURLToPath(new URL('../../.env', import.meta.url))

export function loadDatabaseEnvironment(environmentFile = rootEnvironmentFile) {
  if (!process.env.DATABASE_URL && existsSync(environmentFile)) {
    process.loadEnvFile(environmentFile)
  }
}
