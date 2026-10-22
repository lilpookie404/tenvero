# Lean single-app architecture design

**Status:** Approved on 2026-10-17

## Purpose

Tenvero is a private tenancy-management product for owners and tenants. Its
first milestone is a shared tenancy workspace: passwordless sign-in, owner
property and tenancy setup, tenant invitations, and a privacy-preserving tenant
view.

This design replaces the foundation's separate web/API topology with the
smallest architecture that supports that milestone securely. It preserves the
committed Prisma/PostgreSQL identity and tenancy records, but removes the
unused platform infrastructure and generated API boundary.

## Chosen stack

| Need        | Choice                     | Responsibility                                       |
| ----------- | -------------------------- | ---------------------------------------------------- |
| Application | Next.js, React, TypeScript | One web and server application                       |
| Persistence | PostgreSQL and Prisma      | Relational records, migrations, database constraints |
| Local email | SMTP and Mailpit           | Magic-link and invitation inspection in development  |
| Validation  | Zod                        | Input and environment validation                     |
| Tests       | Vitest and Playwright      | Unit/integration and full browser-flow coverage      |
| Tooling     | pnpm and Turborepo         | Workspace and task execution                         |

Python, agentic AI, and LangSmith evaluations are deferred. They will be
introduced only with a defined AI-assisted workflow and a measurable evaluation
suite.

## Runtime topology

```text
Browser
  |
  v
Next.js application (apps/web)
  |-- React pages and small client-side forms
  |-- Server Actions and Route Handlers
  |-- authentication, authorization, email, and domain services
  |
  v
packages/database -> Prisma -> PostgreSQL

Local development email: SMTP -> Mailpit
```

`apps/web` is the only deployable application. It is responsible for UI,
server-side request handling, authentication, authorization, and email
delivery. React components must not access Prisma, database credentials, raw
tokens, or authorization rules.

`packages/database` owns the Prisma schema, generated client, migrations, seed
data, and database connection construction. It must not own HTTP, UI, or
authentication policy.

## Repository shape

The post-reset repository retains:

```text
apps/web/                 application routes, components, server modules, tests
packages/database/        Prisma schema, migrations, client, database tests
compose.yaml              PostgreSQL and Mailpit only
docs/                     current product and operating documentation
```

Root TypeScript, linting, pnpm, and Turbo configuration remain only where they
directly support those workspaces.

The reset deletes `apps/api`, `packages/api-client`, `packages/ui`,
`packages/contracts`, and `packages/config`. Needed UI, validation, and
environment code moves into `apps/web` before those packages are removed.

The reset also deletes Redis, LocalStack/S3, ClamAV, Terraform, AWS runbooks,
OpenAPI generation, API rewrites, API Dockerfiles, API-specific tests, and CI
checks that exist only for those removed components. Historical Git commits
remain the record of the retired foundation; the live repository will not
retain inactive architecture or documentation.

## Application boundaries

Use Server Actions for normal authenticated form submissions, including profile
completion, property creation, tenancy creation, and invitation management.
Use Route Handlers for magic-link request and consumption, health checks, and
future third-party webhooks.

Server modules perform all authorization from the authenticated account and the
database. Browser-provided role, property, tenancy, account, or email values
are never authority. Domain modules may call `packages/database`; components
and client-side code may not.

The app has no separate internal HTTP API, no OpenAPI document, and no generated
API client. Internal calls use typed TypeScript functions in the same
application.

## Authentication and security

Magic-link requests are validated and rate-limited, then create a random token.
Only a one-way token hash is stored in PostgreSQL. The email link carries the
raw token in its URL fragment, which browsers do not send in an HTTP request.
The consume page posts that fragment token to the server, immediately removes
it from browser history, and never renders it. Tokens are never logged or
persisted in raw form.

Magic links expire after 15 minutes and can be consumed once. Successful
consumption creates an HTTP-only session cookie. Cookies are `SameSite=Lax` and
are marked `Secure` outside local development.

PostgreSQL provides rate limiting without Redis. A `rate_limit_buckets` table
atomically increments one current one-hour bucket for each normalized-email and
IP scope. Scope values are keyed HMACs using an application secret, so raw IP
addresses are not stored. The initial policy is five requests per email and
five requests per IP per hour. Expired buckets are removed during request
handling after 48 hours. The server returns a generic successful response for
permitted and suppressed requests so callers cannot use the endpoint to
discover account existence.

Tenant views show only permitted tenancy identity: property address, tenancy
status, owner display name, and accepted tenant display names. They do not show
email addresses, pending invitations, or audit-event content. The owner may
invite tenants before ownership verification is complete. Verification-pending
status is visible only to the owner; verified status is tenant-visible after
verification succeeds.

## Data rules

PostgreSQL remains the source of truth. Prisma migrations and database
constraints enforce normalized lower-case emails, unique session/magic-link
hashes, one active tenancy per property, one member per account per tenancy,
and one active invitation per recipient per tenancy.

Invitation acceptance executes in one transaction: validate the signed-in
recipient email, expiry, and revocation; consume the invitation only once; and
create the membership. A concurrent repeat becomes a safe idempotent result.

The existing append-only audit record remains, but audit metadata is limited to
allowlisted identifiers and statuses. Audit records are not presented to tenants
in this milestone.

## Local development and verification

Local development starts PostgreSQL and Mailpit with Compose, then starts the
Next.js app directly with pnpm. It does not require Docker images for the app or
any cloud emulator.

Verification consists of:

- Vitest tests for input validation, authentication, authorization, and server
  modules.
- Database integration tests that apply migrations to an empty PostgreSQL
  database and prove critical constraints.
- One Playwright flow that requests an owner magic link through Mailpit,
  completes owner setup, creates a property and tenancy, invites a tenant, and
  confirms the tenant workspace excludes private data.
- CI checks for formatting, linting, type checking, unit/integration tests,
  Next.js build, and the browser flow. No OpenAPI, Terraform, or retired-service
  gate remains.

The app exposes a health endpoint that checks PostgreSQL connectivity. User
errors are safe and generic. Server logs use a request identifier and must not
include raw tokens or URLs containing sensitive query values.

## Migration principles

1. Preserve the committed Task 1–2 contracts and database migration where their
   behavior is still required.
2. Move required validation and UI code into `apps/web` before deleting their
   current packages.
3. Replace API callers with direct server-module calls before deleting the API
   and generated client.
4. Reduce Compose and CI to PostgreSQL, Mailpit, and the single app only after
   the app path has equivalent tests.
5. Delete retired code, dependencies, scripts, Dockerfiles, infrastructure,
   and documentation in the same reset so no obsolete operational path remains.
6. Verify the simplified stack from an empty local database before treating the
   reset as complete.
