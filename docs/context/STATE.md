# Tenvero state snapshot

Snapshot date: 2026-10-28 (Asia/Kolkata).

## Current state

- `29da53e` made `apps/web` self-contained.
- `1baa59c` removed retired platform workspaces and infrastructure.
- `160d6a0` completed the lean migration: PostgreSQL and Mailpit are the only local services, and current documentation describes the single-app architecture.

Verification observed on 2026-10-22:

```text
node --test scripts/check-local-services.test.mjs     pass (4 tests)
docker compose config                                 only postgres and mailpit
pnpm local:up / local:check                           pass
pnpm db:migrate (loaded automatically from .env)      pass
database integration tests                            pass (7 tests)
```

Prisma commands load `.env` when `DATABASE_URL` is not already set, preserving explicit CI and production values. `pnpm check` passed after the migration commit.

Task 1 is merged on `main`: passwordless magic links, hashed 30-day sessions, HTTP-only cookie routes, Mailpit SMTP delivery, and a PostgreSQL-backed HMAC-keyed rate-limit bucket. Verification on 2026-10-22: `pnpm local:check` passed, `pnpm --filter @tenvero/database test:integration` passed (8 tests), and `pnpm check` passed.

## Next work

Task 2 is merged on `main`: owner-gated tenancy operations, recipient-bound invitations, transactional idempotent acceptance, and role-safe workspace projections. Its PR checks passed, including PostgreSQL integration and security scanning.

Task 3 is complete on `codex/owner-tenant-workspace` and awaits review: sign-in, token-fragment consumption, profile completion, owner property/tenancy setup and invitations, invitation acceptance, and privacy-safe tenant workspace pages. Verification on 2026-10-30: `corepack pnpm --filter @tenvero/web test` passed (11 files, 38 tests), `corepack pnpm --filter @tenvero/web typecheck` passed, and `corepack pnpm --filter @tenvero/web build` passed. The local shell is Node 22 while the repository requires Node 24; checks emitted that engine warning, so supported-runtime CI remains the final confirmation.
