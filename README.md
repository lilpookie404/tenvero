# Tenvero

Tenvero is a private tenancy-management application. The repository contains one Next.js application and its PostgreSQL persistence package. Authentication and shared-workspace flows are planned, not yet implemented.

## Local development

```bash
nvm use 24.18.0
corepack pnpm install --frozen-lockfile
cp .env.example .env
corepack pnpm local:up
corepack pnpm local:check
corepack pnpm db:migrate
corepack pnpm dev
```

The application is at http://localhost:3000 and Mailpit is at http://localhost:8025. Run `corepack pnpm local:check` to confirm services and `corepack pnpm local:down` to stop them without deleting data. Use `corepack pnpm local:reset` only when intentionally removing local volumes.

## Repository map

- `apps/web` — the Next.js application, route handlers, server modules, and UI.
- `packages/database` — Prisma schema, migrations, generated client, and tests.
- `docs/runbooks/local-development.md` — setup, migration, test, and recovery steps.

```bash
corepack pnpm check
corepack pnpm --filter @tenvero/database test:integration
```
