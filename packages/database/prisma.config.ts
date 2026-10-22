import { defineConfig } from 'prisma/config'
import { loadDatabaseEnvironment } from './load-environment.js'

loadDatabaseEnvironment()

const databaseUrl = process.env.DATABASE_URL

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
})
