import { createDatabaseClient } from '@tenvero/database'
import { parseAppEnv } from './env'

export function createApplicationDatabase() {
  return createDatabaseClient(parseAppEnv(process.env).DATABASE_URL)
}
