# Tenvero project context

## Verified implementation

Tenvero is a private tenancy-management product. Its current implementation is one Next.js `16.3.8` application in `apps/web`, backed by Prisma `7.10.0` and PostgreSQL through `packages/database`. Local dependencies are PostgreSQL 18 and Mailpit only; Compose exposes their ports on loopback.

The database retains migrations for append-only audit events and the future shared-workspace identity, session, magic-link, property, tenancy, membership, and invitation records. The health route queries PostgreSQL and does not expose connection errors.

## Current boundary

Product authentication, authorization, magic-link delivery, workspace pages, and invitation flows are not implemented. The approved lean architecture design is `docs/superpowers/specs/2026-10-15-lean-single-app-architecture-design.md`.
