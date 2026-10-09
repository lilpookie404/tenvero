import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/client.js'

export function createDatabaseClient(databaseUrl: string): PrismaClient {
  const adapter = new PrismaPg({ connectionString: databaseUrl })
  return new PrismaClient({ adapter })
}

export type TenveroDatabase = ReturnType<typeof createDatabaseClient>

export interface DatabaseHealthConnection {
  check(): Promise<void>
  disconnect(): Promise<void>
}

export function createDatabaseHealthConnection(databaseUrl: string): DatabaseHealthConnection {
  const database = createDatabaseClient(databaseUrl)

  return {
    async check(): Promise<void> {
      await database.$queryRaw`SELECT 1`
    },
    async disconnect(): Promise<void> {
      await database.$disconnect()
    },
  }
}
