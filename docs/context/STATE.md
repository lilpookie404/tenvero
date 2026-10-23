# Tenvero state snapshot

Snapshot date: 2026-10-22 (Asia/Kolkata).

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

Task 1 of the approved shared-tenancy-workspace plan is committed on PR #8: passwordless magic links, hashed 30-day sessions, HTTP-only cookie routes, Mailpit SMTP delivery, and a PostgreSQL-backed HMAC-keyed rate-limit bucket. Verification on 2026-10-22: `pnpm local:check` passed, `pnpm --filter @tenvero/database test:integration` passed (8 tests), and `pnpm check` passed. Do not stage, commit, push, or update PRs without fresh user approval.

## Next work

Task 2 is complete on local branch `codex/authorized-tenancy`: owner-gated tenancy operations, recipient-bound invitations, transactional idempotent acceptance, and role-safe workspace projections are implemented. Verification on 2026-10-23: `pnpm --filter @tenvero/database test:integration` passed (8 tests) and `pnpm check` passed. Task 1 is merged on `main`; Task 2 awaits commit and review.
