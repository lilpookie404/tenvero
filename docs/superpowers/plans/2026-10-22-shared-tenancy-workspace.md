# Shared Tenancy Workspace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver one private owner-to-tenant tenancy flow: passwordless sign-in, owner setup, invitation, acceptance, and a privacy-safe tenant workspace.

**Architecture:** Keep all HTTP handling, session extraction, authorization, mail delivery, and domain operations inside `apps/web`. Keep Prisma schema, migrations, and client construction in `packages/database`. Normal forms use Server Actions; magic-link request and consumption use Route Handlers. No internal HTTP API, extra service, or repository wrapper is introduced.

**Tech Stack:** Next.js 16, React 19, TypeScript, PostgreSQL 18, Prisma 7, Zod 4, Nodemailer, Mailpit, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-10-15-lean-single-app-architecture-design.md`

## Global Constraints

- Preserve existing Prisma migration history and the current single-app topology.
- Store only SHA-256 hashes of random magic-link and session tokens; raw tokens must never be persisted, logged, rendered, or placed in audit metadata.
- Magic links expire after 15 minutes. Sessions are HTTP-only, `SameSite=Lax`, and `Secure` outside local development.
- Rate-limit by normalized email and client IP to five requests per rolling hour using PostgreSQL; store HMACed scope keys, not raw IP addresses.
- Invitations are recipient-email-bound, single-use, revocable, expire after seven days, and are accepted transactionally.
- Tenant responses and markup exclude email addresses, pending/revoked invitations, and audit metadata.
- Do not add payments, files, lifecycle policy, ownership verification, AI, Redis, cloud services, or a second application.

## Review Focus

- An expired, consumed, or email-mismatched magic link cannot create a session; Task 1 tests this.
- The sixth request for one email or IP in one hour returns the same generic result without sending mail; Task 1 tests this.
- A signed-in actor cannot read or mutate another owner’s property, tenancy, or invitation; Task 2 tests this.
- Two simultaneous invitation acceptances create exactly one membership and safely report an already-accepted invitation; Task 2 tests this.
- Raw tokens do not appear in server logs, error bodies, audit records, or rendered HTML; Tasks 1 and 3 test this.

## File structure

| Area         | Files                                              | Responsibility                                                         |
| ------------ | -------------------------------------------------- | ---------------------------------------------------------------------- |
| Database     | `packages/database/prisma/*`                       | Rate-limit bucket migration plus existing identity and tenancy models. |
| Server       | `apps/web/src/lib/auth/*`, `workspace/*`, `mail/*` | Tokens, sessions, policy, domain operations, and mail delivery.        |
| HTTP         | `apps/web/src/app/api/auth/*`                      | Magic-link request, consumption, and logout boundaries.                |
| UI           | `apps/web/src/app/*`, `apps/web/src/components/*`  | Minimal forms and role-specific pages.                                 |
| Verification | `apps/web/e2e/*`, scripts, CI                      | Mailpit-backed happy-path browser flow.                                |

### Task 1: Add passwordless authentication and database-backed rate limits

**Files:**

- Create: `apps/web/src/lib/auth/service.ts`, `apps/web/src/lib/auth/session.ts`, `apps/web/src/lib/auth/service.test.ts`, `apps/web/src/lib/mail/auth-mail.ts`, `apps/web/src/app/api/auth/magic-links/route.ts`, `apps/web/src/app/api/auth/consume/route.ts`, `apps/web/src/app/api/auth/logout/route.ts`
- Modify: `apps/web/src/lib/env.ts`, `apps/web/src/lib/env.test.ts`, `packages/database/prisma/schema.prisma`, `packages/database/src/database.integration.test.ts`, `.env.example`, `packages/database/prisma/migrations/<timestamp>_auth_rate_limits/migration.sql`

**Interfaces:**

- Produces `requestMagicLink(email: string, clientIp: string): Promise<void>`, `consumeMagicLink(token: string): Promise<{ accountId: string; email: string }>`, `getSession(token: string): Promise<{ accountId: string; email: string } | null>`, and `completeProfile(accountId: string, displayName: string): Promise<void>`.
- Produces authenticated request helpers for Task 2 and HTTP-only session cookies for Task 3.

- [x] **Step 1: Write failing authentication and rate-limit tests**

Cover hashed storage, 15-minute expiry, one-time use, generic requests, email/IP sixth-request rejection, and preserving an explicit test client IP.

- [x] **Step 2: Run focused tests to verify failure**

Run: `pnpm --filter @tenvero/web test -- auth/service.test.ts`

Expected: FAIL because auth service, mail adapter, and rate-limit storage do not exist.

- [x] **Step 3: Add the minimal migration, environment fields, and server modules**

Add a `rate_limit_buckets` table keyed by HMACed scope and hour bucket. Add `AUTH_RATE_LIMIT_SECRET` to validated app configuration. Use `crypto.randomBytes(32)` and SHA-256 for tokens; issue mail only after an allowed request. Use Nodemailer through the local SMTP settings.

- [x] **Step 4: Add route-handler boundary tests and implementation**

Require Zod input parsing; return a generic accepted response from requests; create and clear HTTP-only session cookies only in the consume/logout handlers. Never log tokens or request URLs containing them.

- [x] **Step 5: Run Task 1 verification**

Run: `pnpm --filter @tenvero/web test && pnpm --filter @tenvero/web typecheck && pnpm --filter @tenvero/database test:integration`

Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add apps/web packages/database .env.example
git commit -m "feat: add passwordless authentication"
```

### Task 2: Add authorized tenancy operations

**Files:**

- Create: `apps/web/src/lib/workspace/service.ts`, `apps/web/src/lib/workspace/policy.ts`, `apps/web/src/lib/workspace/service.test.ts`
- Modify: `packages/database/src/database.integration.test.ts`, `apps/web/src/lib/schemas/workspace.ts`

**Interfaces:**

- Consumes Task 1’s authenticated actor `{ accountId: string; email: string }`.
- Produces `createProperty`, `createTenancy`, `inviteTenant`, `revokeInvitation`, `acceptInvitation`, and `getWorkspace(actor)` server functions.

- [x] **Step 1: Write failing domain tests**

Cover owner-only property/tenancy/invitation creation, recipient-email matching, expiry and revocation, foreign-resource denial, and concurrent acceptance yielding one membership.

- [x] **Step 2: Run focused tests to verify failure**

Run: `pnpm --filter @tenvero/web test -- workspace/service.test.ts`

Expected: FAIL because authorization and domain operations do not exist.

- [x] **Step 3: Implement policy checks and transactional invitation acceptance**

Derive all authority from the authenticated actor. In one Prisma transaction, validate invitation state and recipient email, atomically consume it, then create the membership; convert the repeat path into a safe idempotent result.

- [x] **Step 4: Project responses by role**

Return owner invitation details only to owners. Return tenants only property address, active tenancy status, owner display name, and accepted tenant display names.

- [x] **Step 5: Run Task 2 verification**

Run: `pnpm --filter @tenvero/web test && pnpm --filter @tenvero/database test:integration`

Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add apps/web packages/database
git commit -m "feat: add authorized tenancy operations"
```

### Task 3: Build the minimal owner and tenant pages

**Files:**

- Create: `apps/web/src/app/auth/sign-in/page.tsx`, `apps/web/src/app/auth/consume/page.tsx`, `apps/web/src/app/auth/profile/page.tsx`, `apps/web/src/app/workspace/page.tsx`, `apps/web/src/app/properties/new/page.tsx`, `apps/web/src/app/invitations/[invitationId]/page.tsx`, and focused form components/tests.
- Modify: `apps/web/src/app/page.tsx`, `apps/web/src/app/globals.css`

**Interfaces:**

- Consumes Task 1 auth helpers and Task 2 workspace functions directly from server code.
- Produces an owner setup/invitation flow and a tenant-safe workspace for Task 4.

- [ ] **Step 1: Write failing page and form tests**

Assert unauthenticated visitors are directed to sign-in; new accounts must complete a profile; owners can create a property/tenancy and invite a tenant; tenant markup contains no email, invitation, or audit data.

- [ ] **Step 2: Run focused tests to verify failure**

Run: `pnpm --filter @tenvero/web test -- workspace`

Expected: FAIL because the pages and forms do not exist.

- [ ] **Step 3: Implement server-rendered pages and small client forms**

Use Server Actions for authenticated mutations. The consume page reads a fragment token client-side, posts it once, removes it with `history.replaceState`, and redirects without rendering it.

- [ ] **Step 4: Run Task 3 verification**

Run: `pnpm --filter @tenvero/web test && pnpm --filter @tenvero/web typecheck && pnpm --filter @tenvero/web build`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web
git commit -m "feat: add shared tenancy workspace pages"
```

### Task 4: Verify the owner-to-tenant browser flow

**Files:**

- Create: `apps/web/playwright.config.ts`, `apps/web/e2e/shared-tenancy-workspace.spec.ts`, `scripts/test-shared-tenancy-workspace.mjs`
- Modify: `apps/web/package.json`, `package.json`, `.github/workflows/integration.yml`, `docs/runbooks/local-development.md`, `docs/context/STATE.md`

**Interfaces:**

- Consumes Tasks 1–3 plus Mailpit’s local HTTP API.
- Produces `pnpm test:e2e:workspace` as the single user-flow release check.

- [ ] **Step 1: Write the failing browser test**

Request owner and tenant links through Mailpit; complete profile/setup; invite and accept; assert the tenant view omits emails and invitations.

- [ ] **Step 2: Run it to verify failure**

Run: `pnpm test:e2e:workspace`

Expected: FAIL because the browser harness and product flow do not exist.

- [ ] **Step 3: Add the smallest browser harness**

Add `@playwright/test` as the only new dependency, reuse the running local app and Compose services, and add the browser flow to the integration workflow.

- [ ] **Step 4: Run final verification**

Run: `pnpm check && pnpm local:up && pnpm local:check && pnpm db:migrate && pnpm --filter @tenvero/database test:integration && pnpm test:e2e:workspace && pnpm local:down`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web scripts package.json pnpm-lock.yaml .github docs
git commit -m "test: verify shared tenancy workspace flow"
```

## Spec coverage self-review

- Single-app server boundaries: Tasks 1–3.
- Token, cookie, and rate-limit requirements: Task 1.
- Authorization, privacy projection, and transactional invitation acceptance: Task 2.
- Owner/tenant screens and token-safe browser behavior: Task 3.
- Mailpit-backed browser verification and CI gate: Task 4.

This plan intentionally excludes payments, files, tenancy lifecycle changes, ownership verification, AI, background workers, Redis, and cloud deployment.
