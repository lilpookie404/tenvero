# ADR 0001: Modular-Monolith Boundaries

- Status: Accepted
- Date: 2026-08-17

## Context

Tenvero needs strong API, data, audit, and UI conventions before product domains exist. Independently deployed services would add network, deployment, observability, and consistency costs without demonstrated scaling or ownership needs.

## Decision

Build the foundation as a typed modular monolith in a pnpm/Turbo monorepo:

- `apps/web` owns Next.js routes and view orchestration and calls the API rather than the database.
- `apps/api` owns HTTP/application orchestration. Future product capabilities begin as cohesive internal modules.
- `packages/database` is the only Prisma/persistence package.
- `packages/contracts` contains framework-light Zod transport, pagination, and audit conventions.
- `packages/api-client` is generated from the API's OpenAPI contract.
- `packages/config` validates environment inputs; `packages/ui` contains presentation-only components.

Applications can depend on packages. Packages cannot depend on applications, and shared packages must not become dumping grounds for feature policy.

## Consequences

Local development, transactions, and refactoring remain simple while boundaries are visible in imports and package manifests. The web cannot bypass API policy. Future domain modules can be extracted only when independent scaling, security, release cadence, or team ownership provides evidence for a service boundary.

Authentication, properties, tenancies, payments, and other product features are not introduced by this decision.
