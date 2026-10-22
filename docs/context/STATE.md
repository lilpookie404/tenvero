# Tenvero state snapshot

Snapshot date: 2026-10-22 (Asia/Kolkata).

## Current state

- `29da53e` made `apps/web` self-contained.
- `1baa59c` removed retired platform workspaces and infrastructure.
- Current uncommitted work reduces Compose and CI to PostgreSQL and Mailpit, and rewrites operating documentation for the lean architecture.

Verification observed on 2026-10-22:

```text
node --test scripts/check-local-services.test.mjs     pass (4 tests)
docker compose config                                 only postgres and mailpit
pnpm local:up / local:check                           pass
pnpm db:migrate (loaded automatically from .env)      pass
database integration tests                            pass (7 tests)
```

Prisma commands load `.env` when `DATABASE_URL` is not already set, preserving explicit CI and production values. Full repository verification remains after documentation changes. Do not stage, commit, or push without fresh user approval.

## Next work

Implement a replacement shared-tenancy-workspace plan for the single-app architecture: passwordless sign-in, server-side authorization, invitations, and role-specific workspace views.
