import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Client } from 'pg'
import { createDatabaseClient, type TenveroDatabase } from './client.js'

const adminDatabaseUrl =
  process.env.DATABASE_URL ?? 'postgresql://tenvero:tenvero-local-password@127.0.0.1:5432/tenvero'
const databaseName = `tenvero_test_${randomUUID().replaceAll('-', '')}`
const testDatabaseUrl = new URL(adminDatabaseUrl)
testDatabaseUrl.pathname = `/${databaseName}`
const initialMigrationPath = fileURLToPath(
  new URL(
    '../prisma/migrations/20260815064000_foundation_audit_events/migration.sql',
    import.meta.url,
  ),
)
const forwardMigrationPath = fileURLToPath(
  new URL(
    '../prisma/migrations/20261008000000_audit_request_id_and_truncate_guard/migration.sql',
    import.meta.url,
  ),
)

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

  it('applies migrations to an empty database and records an opaque-request audit event', async () => {
    const event = await database.auditEvent.create({
      data: {
        eventType: 'test.audit-recorded',
        actorType: 'SYSTEM',
        resourceType: 'foundation-test',
        resourceId: 'database',
        audience: 'INTERNAL',
        requestId: 'caller-request-42',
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

    await expect(
      database.auditEvent.create({
        data: {
          eventType: 'test.request-id-too-long',
          actorType: 'SYSTEM',
          resourceType: 'foundation-test',
          resourceId: 'database',
          audience: 'INTERNAL',
          requestId: 'a'.repeat(129),
          metadata: {},
        },
      }),
    ).rejects.toThrow()

    await expect(
      database.auditEvent.create({
        data: {
          eventType: 'test.request-id-empty',
          actorType: 'SYSTEM',
          resourceType: 'foundation-test',
          resourceId: 'database',
          audience: 'INTERNAL',
          requestId: '',
          metadata: {},
        },
      }),
    ).rejects.toThrow()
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
    await expect(database.$executeRawUnsafe('TRUNCATE TABLE "audit_events"')).rejects.toThrow(
      /append-only/iu,
    )
  })

  it('migrates legacy UUID request IDs to bounded text without losing their value', async () => {
    const legacyDatabaseName = `tenvero_legacy_${randomUUID().replaceAll('-', '')}`
    const legacyDatabaseUrl = new URL(adminDatabaseUrl)
    legacyDatabaseUrl.pathname = `/${legacyDatabaseName}`
    const legacyRequestId = randomUUID()
    const admin = new Client({ connectionString: adminDatabaseUrl })
    let legacy: Client | undefined

    await admin.connect()
    await admin.query(`CREATE DATABASE "${legacyDatabaseName}"`)

    try {
      legacy = new Client({ connectionString: legacyDatabaseUrl.toString() })
      await legacy.connect()
      await legacy.query(await readFile(initialMigrationPath, 'utf8'))
      await legacy.query(
        `INSERT INTO "audit_events" (
          "id", "event_type", "actor_type", "resource_type", "resource_id", "audience", "request_id"
        ) VALUES ($1, $2, 'SYSTEM', $3, $4, 'INTERNAL', $5)`,
        [randomUUID(), 'test.legacy-request-id', 'foundation-test', 'legacy-row', legacyRequestId],
      )
      await legacy.query(await readFile(forwardMigrationPath, 'utf8'))

      const migrated = await legacy.query<{ request_id: string; data_type: string }>(
        `SELECT event.request_id, column_info.data_type
         FROM "audit_events" AS event
         CROSS JOIN information_schema.columns AS column_info
         WHERE column_info.table_schema = 'public'
           AND column_info.table_name = 'audit_events'
           AND column_info.column_name = 'request_id'`,
      )

      expect(migrated.rows).toEqual([
        { request_id: legacyRequestId, data_type: 'character varying' },
      ])
    } finally {
      await legacy?.end().catch(() => undefined)
      await admin.query(`DROP DATABASE IF EXISTS "${legacyDatabaseName}" WITH (FORCE)`)
      await admin.end()
    }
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
