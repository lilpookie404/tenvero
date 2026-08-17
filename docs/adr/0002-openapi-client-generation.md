# ADR 0002: Generate the API Client from OpenAPI

- Status: Accepted
- Date: 2026-08-17

## Context

The Next.js application needs typed access to the NestJS API. Handwritten duplicate response types can drift from controllers and provide no machine-verifiable compatibility gate.

## Decision

NestJS controller metadata is the source of the OpenAPI document. `pnpm openapi:generate` creates `packages/api-client/openapi/openapi.json`, then `openapi-typescript` creates `packages/api-client/src/generated/schema.ts`. Both deterministic artifacts are committed.

`@tenvero/api-client` wraps `openapi-fetch` and exposes the generated paths to the web. Generated files are never edited manually. Any API-contract change must regenerate and commit both artifacts. `pnpm openapi:check` regenerates them and fails on a Git diff; the quality workflow runs this gate.

Runtime validation for cross-cutting contracts remains in `@tenvero/contracts`. Generation supplies compile-time transport types, not business validation.

## Consequences

Controller changes produce reviewable specification/type diffs and consumers fail type checking when contracts change. The repository carries generated files so builds and editors do not depend on a running API. Developers must keep NestJS response metadata accurate and regenerate artifacts in the same change.
