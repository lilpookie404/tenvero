import { randomUUID } from 'node:crypto'
import { loadDatabaseEnvironment } from '../load-environment.js'
import { Prisma } from '../src/generated/client.js'
import { createDatabaseClient } from '../src/client.js'

loadDatabaseEnvironment()

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to seed the database')
}

const database = createDatabaseClient(databaseUrl)

try {
  await database.auditEvent.create({
    data: {
      eventType: 'system.seeded',
      actorType: 'SYSTEM',
      resourceType: 'platform',
      resourceId: 'tenvero',
      audience: 'INTERNAL',
      requestId: randomUUID(),
      metadata: { seedVersion: 1 },
      deduplicationKey: 'system.seeded:v1',
    },
  })
} catch (error) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) {
    throw error
  }
} finally {
  await database.$disconnect()
}
