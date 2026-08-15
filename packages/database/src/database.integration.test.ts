import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Client } from 'pg'
import { createDatabaseClient, type TenveroDatabase } from './client.js'

const adminDatabaseUrl =
  process.env.DATABASE_URL ?? 'postgresql://tenvero:tenvero-local-password@127.0.0.1:5432/tenvero'
const databaseName = `tenvero_test_${randomUUID().replaceAll('-', '')}`
const testDatabaseUrl = new URL(adminDatabaseUrl)
testDatabaseUrl.pathname = `/${databaseName}`

describe('database foundation', () => {
  let database: TenveroDatabase

  beforeAll(async () => {
    const admin = new Client({ connectionString: adminDatabaseUrl })
    await admin.connect()
    await admin.query(`CREATE DATABASE "${databaseName}"`)
    await admin.end()

    execFileSync('prisma', ['migrate', 'deploy', '--config', 'prisma.config.ts'], {
      cwd: new URL('..', import.meta.url),
      env: { ...process.env, DATABASE_URL: testDatabaseUrl.toString() },
      stdio: 'pipe',
    })

    database = createDatabaseClient(testDatabaseUrl.toString())
  }, 30_000)

  afterAll(async () => {
    await database?.$disconnect()
    const admin = new Client({ connectionString: adminDatabaseUrl })
    await admin.connect()
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`)
    await admin.end()
  })

  it('applies migrations to an empty database and records an audit event', async () => {
    const event = await database.auditEvent.create({
      data: {
        eventType: 'test.audit-recorded',
        actorType: 'SYSTEM',
        resourceType: 'foundation-test',
        resourceId: 'database',
        audience: 'INTERNAL',
        requestId: randomUUID(),
        metadata: { source: 'integration-test' },
      },
    })

    expect(event.id).toMatch(/^[0-9a-f-]{36}$/u)
    await expect(
      database.auditEvent.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({
      eventType: 'test.audit-recorded',
      metadata: { source: 'integration-test' },
    })
  })

  it('keeps audit records append-only', async () => {
    const event = await database.auditEvent.create({
      data: {
        eventType: 'test.immutable',
        actorType: 'SYSTEM',
        resourceType: 'foundation-test',
        resourceId: 'append-only',
        audience: 'INTERNAL',
        requestId: randomUUID(),
        metadata: {},
      },
    })

    await expect(
      database.auditEvent.update({
        where: { id: event.id },
        data: { metadata: { changed: true } },
      }),
    ).rejects.toThrow(/append-only/iu)
    await expect(database.auditEvent.delete({ where: { id: event.id } })).rejects.toThrow(
      /append-only/iu,
    )
  })

  it('seeds the foundation event idempotently', async () => {
    const seedEnvironment = { ...process.env, DATABASE_URL: testDatabaseUrl.toString() }

    execFileSync('tsx', ['prisma/seed.ts'], {
      cwd: new URL('..', import.meta.url),
      env: seedEnvironment,
      stdio: 'pipe',
    })
    execFileSync('tsx', ['prisma/seed.ts'], {
      cwd: new URL('..', import.meta.url),
      env: seedEnvironment,
      stdio: 'pipe',
    })

    await expect(
      database.auditEvent.count({ where: { deduplicationKey: 'system.seeded:v1' } }),
    ).resolves.toBe(1)
  })
})
