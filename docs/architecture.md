# Foundation Architecture

Tenvero begins as a typed modular monolith: one web application, one API application, one PostgreSQL database, and explicit shared packages in a pnpm/Turbo monorepo. The current foundation proves platform conventions without introducing product domains.

## Runtime topology

```text
Browser
  |
  v
Next.js web (3000) ---- server-side typed HTTP ----> NestJS API (4000)
                                                    |  |  |  |  |
                                                    v  v  v  v  v
                                        PostgreSQL Redis LocalStack S3 Mailpit ClamAV
```

The web uses the Next.js App Router, Server Components by default, the Node.js runtime, and standalone production output. Browser requests to `/api/v1/*` are rewritten to the API; server-side calls use `API_INTERNAL_URL`. The API owns HTTP behavior and probes every required dependency through `/api/v1/health/ready`.

The production web and API images use pinned Node `24.18.0` build/runtime bases and run as the unprivileged `node` user. The Compose `staging` profile builds those images and gates startup on healthy infrastructure and successful migration/seed execution.

## Workspace boundaries

| Workspace             | Owns                                                                                   | Must not own                                            |
| --------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `apps/web`            | routes, server-side view orchestration, status UI                                      | SQL, Prisma, infrastructure clients, domain persistence |
| `apps/api`            | HTTP controllers, application orchestration, probes, request/error/logging conventions | reusable UI, direct schema duplication                  |
| `packages/contracts`  | transport schemas, pagination cursors, audit-event conventions                         | NestJS, Next.js, Prisma, network or database access     |
| `packages/api-client` | checked-in OpenAPI document, generated types, typed fetch client                       | handwritten copies of API response shapes               |
| `packages/database`   | Prisma schema/client, migrations, seed, persistence helpers                            | HTTP or presentation concerns                           |
| `packages/config`     | Zod-validated server/web environment contracts                                         | feature policy or runtime side effects                  |
| `packages/ui`         | reusable presentational components                                                     | API calls, application state, persistence               |

Applications may depend on packages; packages do not depend on applications. Shared contracts stay framework-light. The web reaches persistence only through the API. Future product capabilities should begin as cohesive modules inside the API and become separate services only when operational evidence requires it.

## Platform conventions

- ESM and strict TypeScript are repository defaults.
- API failures use RFC 9457-style `application/problem+json` bodies with stable codes, timestamps, and request IDs.
- A valid incoming `x-request-id` is preserved; otherwise the API creates one and returns it in the response.
- Pagination uses opaque cursor helpers from `@tenvero/contracts`; clients must not infer cursor contents.
- Audit events use namespaced event types, explicit actor/resource/audience fields, and append-only database enforcement.
- The OpenAPI document is generated from NestJS metadata. Generated types and the document are checked in and CI rejects drift.
- Environment variables are parsed at application boundaries. Secrets belong in local ignored files or an approved secret store, never source control.

## Data foundation

The only product-adjacent table is `audit_events`, included to establish conventions. Its migration creates indexed immutable events and database triggers that reject updates, deletes, and truncation. The seed inserts one `system.seeded` event behind a unique deduplication key, making repeated seed runs safe.

Authentication, properties, tenancies, payments, and user-facing workflows remain out of scope. Their identifiers in the audit schema are correlation fields, not implemented domain models.

## Delivery model

Pull requests run independent quality, integration, container, security, and infrastructure workflows. No deploy workflow exists. Terraform under `infra/terraform` is a future-state design tested only with mocked AWS providers; it has never been authorized for apply.

Architecture decisions:

- [ADR 0001: Modular-monolith boundaries](adr/0001-modular-monolith-boundaries.md)
- [ADR 0002: OpenAPI client generation](adr/0002-openapi-client-generation.md)
- [ADR 0003: Defer AWS deployment](adr/0003-defer-aws-deployment.md)
