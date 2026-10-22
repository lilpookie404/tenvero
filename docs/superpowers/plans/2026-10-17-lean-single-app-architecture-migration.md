# Lean Single-App Architecture Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the web-plus-Nest foundation with one independently runnable
Next.js application backed by PostgreSQL and Mailpit, then remove every retired
runtime, package, workflow, and document.

**Architecture:** `apps/web` becomes the only deployable application and owns
pages, server code, environment parsing, and its local health check.
`packages/database` remains the only shared package, owning Prisma and
PostgreSQL access. Docker Compose runs PostgreSQL and Mailpit only.

**Tech Stack:** Next.js 16, React 19, TypeScript, PostgreSQL 18, Prisma 7,
Zod 4, Nodemailer, Mailpit, Vitest, Playwright, pnpm 11, Turborepo 2.

**Spec:** `docs/superpowers/specs/2026-10-15-lean-single-app-architecture-design.md`

## Global Constraints

- Keep the committed identity, tenancy, session, invitation, and audit
  migrations in `packages/database`; do not reset or rewrite migration history.
- `apps/web` is the only application after the migration; do not retain a
  compatibility proxy, internal API call, OpenAPI artifact, or generated client.
- PostgreSQL and Mailpit are the only Compose services; the application runs
  directly with pnpm in local development.
- Do not add Redis, cloud storage, malware scanning, Terraform, AWS resources,
  Python, agentic AI, or LangSmith to this migration.
- Preserve token-safe logging behavior: no raw token or full sensitive URL may
  reach a response or log.
- No user-data-destructive database command is part of the migration; use an
  isolated test database for verification.
- Do not stage, commit, push, or discard unrelated existing work without fresh
  user authorization.

## Review Focus

- A Next.js build or page still importing a removed `@tenvero/*` package must
  fail during typecheck rather than at runtime.
- The health endpoint must return a non-200 response when PostgreSQL is
  unreachable and must disconnect its Prisma client in either outcome.
- Compose must expose only loopback PostgreSQL and Mailpit ports, and a fresh
  `docker compose config` must contain no retired service name.
- Root scripts and CI must not reference OpenAPI, Terraform, NestJS, Redis,
  LocalStack, ClamAV, or a deleted path.
- The rewritten documentation must describe the committed Task 1–2 persistence
  work accurately and label future authentication/UI work as unimplemented.

---

## File structure

| Path                                   | Responsibility after migration                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| `apps/web/src/lib/env.ts`              | Validate the single application's database, mail, origin, and proxy environment.   |
| `apps/web/src/lib/database.ts`         | Construct the process-local Prisma client from validated environment.              |
| `apps/web/src/app/api/health/route.ts` | Report whether the app can query PostgreSQL.                                       |
| `apps/web/src/app/page.tsx`            | Render a product-neutral Tenvero entry page without status-spine dependencies.     |
| `packages/database`                    | Prisma schema, migrations, seed, generated client, and database integration tests. |
| `compose.yaml`                         | PostgreSQL and Mailpit local dependencies only.                                    |
| `docs/runbooks/local-development.md`   | The current local setup, migration, test, and cleanup instructions.                |

## Task 1: Make the Next.js app self-contained

**Files:**

- Create: `apps/web/src/lib/env.ts`, `apps/web/src/lib/env.test.ts`,
  `apps/web/src/lib/database.ts`, `apps/web/src/app/api/health/route.test.ts`
- Modify: `apps/web/package.json`, `apps/web/next.config.ts`,
  `apps/web/src/app/api/health/route.ts`, `apps/web/src/app/page.tsx`,
  `apps/web/src/app/globals.css`, `apps/web/tsconfig.json`
- Delete: `apps/web/src/lib/foundation-status.ts`,
  `apps/web/src/lib/foundation-status.test.ts`, `apps/web/src/components/status-shell.tsx`,
  `apps/web/src/components/status-shell.test.tsx`

**Interfaces:**

- Consumes: `createDatabaseClient(databaseUrl: string): PrismaClient` from
  `@tenvero/database`.
- Produces: `parseAppEnv(source): AppEnvironment` and a same-origin
  `GET /api/health` that checks PostgreSQL directly.

- [ ] **Step 1: Write the failing app-environment tests**

Create `apps/web/src/lib/env.test.ts` with tests asserting that
`parseAppEnv` accepts a complete local configuration, defaults
`TRUST_PROXY_HOPS` to `0`, and rejects a missing `DATABASE_URL`, malformed
`APP_ORIGIN`, or invalid `MAIL_FROM`.

- [ ] **Step 2: Run the focused environment test to verify it fails**

Run: `pnpm --filter @tenvero/web test -- env`

Expected: FAIL because `apps/web/src/lib/env.ts` does not exist.

- [ ] **Step 3: Implement the single-app environment module**

In `apps/web/src/lib/env.ts`, export:

```ts
export type AppEnvironment = Readonly<{
  APP_ORIGIN: string
  DATABASE_URL: string
  MAIL_FROM: string
  SMTP_HOST: string
  SMTP_PORT: number
  TRUST_PROXY_HOPS: number
}>

export function parseAppEnv(source: Record<string, string | undefined>): AppEnvironment
```

Use Zod. `DATABASE_URL` must begin with `postgresql://`, `MAIL_FROM` must be
an email, `SMTP_PORT` must be a valid TCP port, and `TRUST_PROXY_HOPS` must be
an integer from `0` through `3` with default `0`.

- [ ] **Step 4: Run the focused environment test to verify it passes**

Run: `pnpm --filter @tenvero/web test -- env`

Expected: PASS.

- [ ] **Step 5: Write the failing health-route tests**

In `apps/web/src/app/api/health/route.test.ts`, mock only the database factory
boundary. Assert `GET()` returns `{ status: 'healthy', service: 'tenvero-web' }`
with status 200 after a successful `SELECT 1`, and returns status 503 without
exposing a database error when the query rejects. Assert disconnect runs in
both cases.

- [ ] **Step 6: Run the focused health-route test to verify it fails**

Run: `pnpm --filter @tenvero/web test -- health`

Expected: FAIL because the current route does not query PostgreSQL.

- [ ] **Step 7: Replace the status-shell/API boundary with app-local code**

Add `apps/web/src/lib/database.ts`, which constructs the Prisma client from
`parseAppEnv(process.env).DATABASE_URL`. Update `GET()` to execute `SELECT 1`,
return the existing healthy payload on success, and return only
`{ status: 'unavailable', service: 'tenvero-web' }` with HTTP 503 on failure.
Always disconnect before returning.

Replace the foundation status page with a static Tenvero entry page that does
not make network requests or mention infrastructure status. Remove the status
loader/components and remove `rewrites`, `transpilePackages`, and output-file
tracing entries that existed only for deleted workspaces.

Move the still-required Task 1 Zod schemas into `apps/web/src/lib/schemas/`
and update their tests there. Do not move obsolete foundation health/problem
schemas.

- [ ] **Step 8: Make the web package own its direct dependencies**

Add `@tenvero/database` and `zod` to `apps/web` dependencies. Do not add
Nodemailer until a route sends mail in the later product-flow implementation.
Remove all dependencies on `@tenvero/api-client`, `@tenvero/config`, and
`@tenvero/ui`.

- [ ] **Step 9: Run app verification**

Run: `pnpm --filter @tenvero/web test && pnpm --filter @tenvero/web typecheck && pnpm --filter @tenvero/web build`

Expected: PASS with no import from a package scheduled for deletion.

- [ ] **Step 10: Commit**

```bash
git add apps/web
git commit -m "refactor: make web app self-contained"
```

## Task 2: Remove retired workspaces and infrastructure code

**Files:**

- Modify: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json`,
  `packages/eslint-config/package.json`, `packages/eslint-config/base.mjs`,
  `packages/typescript-config/package.json`
- Delete: `apps/api/`, `packages/api-client/`, `packages/contracts/`,
  `packages/config/`, `packages/ui/`, `infra/`, `apps/web/Dockerfile`,
  `packages/eslint-config/nest.mjs`, `packages/eslint-config/react.mjs`,
  `packages/typescript-config/nest.json`, `packages/typescript-config/react-library.json`,
  `scripts/check-terraform.mjs`, `scripts/check-terraform.test.mjs`,
  `scripts/ensure-api-dev-dependencies.mjs`, `scripts/smoke-local-staging.mjs`,
  `scripts/smoke-local-staging.test.mjs`

**Interfaces:**

- Consumes: the self-contained web application from Task 1.
- Produces: a workspace containing only `apps/web`, `packages/database`, and
  shared lint/TypeScript configuration.

- [ ] **Step 1: Write a failing repository-boundary test**

Add `scripts/lean-architecture.test.mjs`. It must read root manifests and
assert that workspace package names are exactly `@tenvero/web`,
`@tenvero/database`, `@tenvero/eslint-config`, and
`@tenvero/typescript-config`; root scripts do not include `openapi` or
`infra`; and the filesystem has no `apps/api`, `packages/api-client`,
`packages/contracts`, `packages/config`, `packages/ui`, or `infra` path.

- [ ] **Step 2: Run the repository-boundary test to verify it fails**

Run: `node --test scripts/lean-architecture.test.mjs`

Expected: FAIL because the retired workspaces and scripts still exist.

- [ ] **Step 3: Delete the retired code and remove its package references**

Delete the paths listed above only after Task 1 has no remaining imports from
them. Remove NestJS, AWS SDK, Redis, OpenAPI, Pino, RxJS, Radix, and related
unused catalog/override entries. Keep Zod, Nodemailer, Prisma, PostgreSQL,
Next.js, React, Vitest, TypeScript, and Tailwind entries needed by the retained
workspaces or approved later product work.

Remove the `openapi:generate`, `openapi:check`, `infra:check`, staging-image,
and retired-service scripts. Replace root scripts with `local:up`,
`local:down`, `local:reset`, `local:check`, and `check` commands that are
valid for the retained workspaces. Remove the Turbo `openapi:spec` task.

Update `pnpm-workspace.yaml` to enumerate `apps/web`, `packages/database`,
`packages/eslint-config`, and `packages/typescript-config` rather than a broad
glob, preventing a future forgotten package from silently entering the build.
Run `pnpm install --lockfile-only` after manifest changes.

- [ ] **Step 4: Run the repository-boundary test to verify it passes**

Run: `node --test scripts/lean-architecture.test.mjs`

Expected: PASS.

- [ ] **Step 5: Run retained-workspace verification**

Run: `pnpm install --frozen-lockfile && pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`

Expected: PASS; no command resolves a retired package or task.

- [ ] **Step 6: Commit**

```bash
git add package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json apps packages scripts infra
git commit -m "refactor: remove retired platform stack"
```

## Task 3: Reduce local services and CI to the lean stack

**Files:**

- Create: `scripts/check-local-services.test.mjs`
- Modify: `compose.yaml`, `.env.example`, `scripts/check-local-services.mjs`,
  `.github/workflows/quality.yml`, `.github/workflows/integration.yml`,
  `.github/dependabot.yml`
- Delete: `.github/workflows/containers.yml`, `.github/workflows/infrastructure.yml`

**Interfaces:**

- Consumes: root local scripts from Task 2 and `GET /api/health` from Task 1.
- Produces: a local and CI setup with only PostgreSQL and Mailpit service
  dependencies.

- [ ] **Step 1: Write failing local-service checks**

Update `scripts/check-local-services.test.mjs` so `checkLocalServices` is
expected to return exactly `postgres` and `mailpit`, and errors from either
service produce `down` status without throwing.

- [ ] **Step 2: Run the focused local-service test to verify it fails**

Run: `node --test scripts/check-local-services.test.mjs`

Expected: FAIL because the current checker includes Redis, storage, and ClamAV.

- [ ] **Step 3: Simplify Compose, environment examples, and local checks**

Keep only loopback-bound `postgres` and `mailpit` services and their named
volumes in `compose.yaml`. Delete the staging profile, migration/API/web
services, Redis, LocalStack, storage initialization, ClamAV, related networks,
and their volumes.

Reduce `.env.example` to Node environment, `APP_ORIGIN`, `DATABASE_URL`,
`MAIL_FROM`, SMTP/Mailpit settings, `TRUST_PROXY_HOPS`, PostgreSQL values, and
the local check timeout. Update `checkLocalServices` to check only PostgreSQL
and Mailpit.

- [ ] **Step 4: Run the local-service test to verify it passes**

Run: `node --test scripts/check-local-services.test.mjs && docker compose config`

Expected: PASS; rendered Compose contains only `postgres` and `mailpit`.

- [ ] **Step 5: Replace CI gates**

In `quality.yml`, remove the OpenAPI drift step and rename the job to describe
format/lint/type/test/build checks. In `integration.yml`, start only PostgreSQL
and Mailpit, use the lean environment variables, apply Prisma migrations, run
the database integration test, run `pnpm local:check`, and tear down Compose.
Delete container and Terraform workflows. Remove both Docker Dependabot entries
because Task 2 deletes both application Dockerfiles.

- [ ] **Step 6: Run local lean-stack verification**

Run: `pnpm local:up && pnpm local:check && pnpm db:migrate && pnpm --filter @tenvero/database test:integration && pnpm local:down`

Expected: PASS. The final command stops services without deleting volumes.

- [ ] **Step 7: Commit**

```bash
git add compose.yaml .env.example scripts .github package.json
git commit -m "chore: simplify local services and CI"
```

## Task 4: Replace retired documentation with current operating guidance

**Files:**

- Create: `docs/runbooks/local-development.md`
- Modify: `README.md`, `docs/architecture.md`, `docs/context/PROJECT.md`,
  `docs/context/DECISIONS.md`, `docs/context/STATE.md`, `AGENTS.md`
- Delete: `docs/adr/0001-modular-monolith-boundaries.md`,
  `docs/adr/0002-openapi-client-generation.md`,
  `docs/adr/0003-defer-aws-deployment.md`,
  `docs/audits/2026-10-09-foundation-audit.md`,
  `docs/runbooks/aws-staging-bootstrap.md`, `docs/runbooks/local-staging.md`,
  `docs/superpowers/plans/2026-10-08-container-security-remediation.md`,
  `docs/superpowers/plans/2026-10-09-shared-tenancy-workspace.md`,
  `docs/superpowers/specs/2026-10-09-shared-tenancy-workspace-design.md`

**Interfaces:**

- Consumes: verified retained paths and commands from Tasks 1–3.
- Produces: documentation that represents the lean stack as implemented and
  labels future product workflows as planned.

- [ ] **Step 1: Write a failing documentation-consistency test**

Extend `scripts/lean-architecture.test.mjs` to scan `README.md`,
`docs/architecture.md`, `docs/context/`, and `docs/runbooks/` for retired
terms: `NestJS`, `OpenAPI`, `Redis`, `LocalStack`, `ClamAV`, `Terraform`,
`apps/api`, and `packages/api-client`. Allow the names only in the architecture
reset spec and this migration plan, where they describe removals.

- [ ] **Step 2: Run the documentation-consistency test to verify it fails**

Run: `node --test scripts/lean-architecture.test.mjs`

Expected: FAIL because current documentation describes the retired foundation.

- [ ] **Step 3: Rewrite current documentation and delete retired documents**

Rewrite the README as the lean local setup: Node 24.18.0, pnpm 11.21.0,
PostgreSQL, Mailpit, `pnpm local:up`, `pnpm dev`, migration commands, tests,
and safe cleanup. Rewrite `docs/architecture.md` around the single Next.js app
and `packages/database`. Add `docs/runbooks/local-development.md` with exact
start, migrate, test, inspect-email, and shutdown commands.

Update `PROJECT.md` only with verified post-migration facts. Update
`DECISIONS.md` to record the confirmed single-app decision and remove replaced
OpenAPI, LocalStack, and Terraform decisions. Update `STATE.md` with the new
commit/working-tree evidence, completed reset verification, and the next
unimplemented product task. Update `AGENTS.md` only where its session guidance
references deleted documents or stale execution assumptions.

Delete the retired ADRs, audit, runbooks, old implementation plan, and old
design spec listed above. Keep the approved lean architecture design and this
migration plan as the current historical design record.

- [ ] **Step 4: Run the documentation-consistency test to verify it passes**

Run: `node --test scripts/lean-architecture.test.mjs`

Expected: PASS; current operating documentation has no retired-stack reference.

- [ ] **Step 5: Run final reset verification**

Run: `pnpm check && pnpm local:up && pnpm local:check && pnpm db:migrate && pnpm --filter @tenvero/database test:integration && pnpm local:down && git diff --check`

Expected: PASS. Verify `git status --short` contains only intentional reset
changes and pre-existing user-owned documentation changes.

- [ ] **Step 6: Commit**

```bash
git add README.md AGENTS.md docs scripts
git commit -m "docs: record lean single-app architecture"
```

## Spec coverage self-review

- Chosen stack and one-app topology: Tasks 1–3.
- Retained database boundary and migration history: Tasks 1–2.
- Full removal of retired runtime, packages, infrastructure, CI, and documents:
  Tasks 2–4.
- Direct PostgreSQL health check and no sensitive error exposure: Task 1.
- PostgreSQL/Mailpit local runtime and verification: Task 3.
- Current documentation and future AI deferral: Task 4.

This plan intentionally does not implement magic-link routes, database-backed
rate limits, invitations, UI workflows, or Playwright. Those are product
features to be implemented in a replacement shared-tenancy-workspace plan after
the lean architecture is verified.
