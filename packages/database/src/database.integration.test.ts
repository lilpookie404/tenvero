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

  it('uses one rate-limit bucket for each hashed scope and hour', async () => {
    const hourStart = new Date('2026-10-22T18:00:00.000Z')

    await database.rateLimitBucket.upsert({
      where: { scopeHash_hourStart: { scopeHash: 'a'.repeat(64), hourStart } },
      create: { scopeHash: 'a'.repeat(64), hourStart, count: 1 },
      update: { count: { increment: 1 } },
    })
    const bucket = await database.rateLimitBucket.upsert({
      where: { scopeHash_hourStart: { scopeHash: 'a'.repeat(64), hourStart } },
      create: { scopeHash: 'a'.repeat(64), hourStart, count: 1 },
      update: { count: { increment: 1 } },
    })

    expect(bucket.count).toBe(2)
  })

  it('enforces identity and tenancy uniqueness constraints', async () => {
    const ownerId = randomUUID()
    const tenantId = randomUUID()
    const propertyId = randomUUID()
    const tenancyId = randomUUID()
    const invitationId = randomUUID()
    const now = new Date().toISOString()
    const later = new Date(Date.now() + 60_000).toISOString()

    await database.$executeRawUnsafe(
      `INSERT INTO accounts (id, email, created_at, updated_at) VALUES ('${ownerId}', 'owner@example.com', '${now}', '${now}')`,
    )
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO accounts (id, email, created_at, updated_at) VALUES ('${randomUUID()}', 'owner@example.com', '${now}', '${now}')`,
      ),
    ).rejects.toThrow()
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO accounts (id, email, created_at, updated_at) VALUES ('${randomUUID()}', 'Owner@Example.com', '${now}', '${now}')`,
      ),
    ).rejects.toThrow()

    await database.$executeRawUnsafe(
      `INSERT INTO properties (id, owner_id, address, created_at, updated_at) VALUES ('${propertyId}', '${ownerId}', '12 Park Street', '${now}', '${now}')`,
    )
    await database.$executeRawUnsafe(
      `INSERT INTO tenancies (id, property_id, status, created_at, updated_at) VALUES ('${tenancyId}', '${propertyId}', 'ACTIVE', '${now}', '${now}')`,
    )
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO tenancies (id, property_id, status, created_at, updated_at) VALUES ('${randomUUID()}', '${propertyId}', 'ACTIVE', '${now}', '${now}')`,
      ),
    ).rejects.toThrow()

    await database.$executeRawUnsafe(
      `INSERT INTO accounts (id, email, created_at, updated_at) VALUES ('${tenantId}', 'tenant@example.com', '${now}', '${now}')`,
    )
    await database.$executeRawUnsafe(
      `INSERT INTO tenancy_members (id, tenancy_id, account_id, created_at) VALUES ('${randomUUID()}', '${tenancyId}', '${tenantId}', '${now}')`,
    )
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO tenancy_members (id, tenancy_id, account_id, created_at) VALUES ('${randomUUID()}', '${tenancyId}', '${tenantId}', '${now}')`,
      ),
    ).rejects.toThrow()

    await database.$executeRawUnsafe(
      `INSERT INTO tenancy_invitations (id, tenancy_id, recipient_email, expires_at, created_at, updated_at) VALUES ('${invitationId}', '${tenancyId}', 'invitee@example.com', '${later}', '${now}', '${now}')`,
    )
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO tenancy_invitations (id, tenancy_id, recipient_email, expires_at, created_at, updated_at) VALUES ('${randomUUID()}', '${tenancyId}', 'invitee@example.com', '${later}', '${now}', '${now}')`,
      ),
    ).rejects.toThrow()
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO tenancy_invitations (id, tenancy_id, recipient_email, expires_at, created_at, updated_at) VALUES ('${randomUUID()}', '${tenancyId}', 'Invitee@Example.com', '${later}', '${now}', '${now}')`,
      ),
    ).rejects.toThrow()
  })

  it('rejects duplicate magic-link and session token hashes', async () => {
    const account = await database.account.create({
      data: { email: 'token-owner@example.com' },
    })
    const expiresAt = new Date(Date.now() + 60_000)

    await database.magicLink.create({
      data: { email: account.email, tokenHash: 'magic-link-hash', expiresAt },
    })
    await expect(
      database.magicLink.create({
        data: { email: account.email, tokenHash: 'magic-link-hash', expiresAt },
      }),
    ).rejects.toThrow()
    await expect(
      database.$executeRawUnsafe(
        `INSERT INTO magic_links (id, email, token_hash, expires_at, created_at) VALUES ('${randomUUID()}', 'Token-Owner@Example.com', 'other-magic-link-hash', '${expiresAt.toISOString()}', '${new Date().toISOString()}')`,
      ),
    ).rejects.toThrow()

    await database.session.create({
      data: { accountId: account.id, tokenHash: 'session-hash', expiresAt },
    })
    await expect(
      database.session.create({
        data: { accountId: account.id, tokenHash: 'session-hash', expiresAt },
      }),
    ).rejects.toThrow()
  })

  it('allows only one transaction to consume an invitation and create membership', async () => {
    const owner = await database.account.create({ data: { email: 'concurrent-owner@example.com' } })
    const tenant = await database.account.create({
      data: { email: 'concurrent-tenant@example.com' },
    })
    const property = await database.property.create({
      data: { ownerId: owner.id, address: '42 Concurrency Lane' },
    })
    const tenancy = await database.tenancy.create({
      data: { propertyId: property.id, status: 'ACTIVE' },
    })
    const invitation = await database.tenancyInvitation.create({
      data: {
        tenancyId: tenancy.id,
        recipientEmail: tenant.email,
        expiresAt: new Date(Date.now() + 60_000),
      },
    })
    const accept = () =>
      database.$transaction(async (transaction) => {
        const consumed = await transaction.tenancyInvitation.updateMany({
          where: { id: invitation.id, acceptedAt: null, revokedAt: null },
          data: { acceptedAt: new Date() },
        })

        if (consumed.count === 0) return 'already-accepted'

        await transaction.tenancyMember.create({
          data: { tenancyId: tenancy.id, accountId: tenant.id },
        })
        return 'accepted'
      })

    await expect(Promise.all([accept(), accept()])).resolves.toEqual(
      expect.arrayContaining(['accepted', 'already-accepted']),
    )
    await expect(
      database.tenancyMember.count({ where: { tenancyId: tenancy.id, accountId: tenant.id } }),
    ).resolves.toBe(1)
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
