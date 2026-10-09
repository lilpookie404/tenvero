# Tenvero

Tenvero is a foundation-stage property-management platform. This repository currently provides a typed modular-monolith shell, local infrastructure, production container images, CI gates, and a **mock-only** model of a future AWS staging environment. Authentication, properties, tenancies, payments, and all product workflows are intentionally out of scope.

> **AWS hold:** Do not run `terraform apply`. No AWS resource may be created until funding is available, a positive monthly budget is approved, and deployment receives explicit approval. See the [AWS staging bootstrap runbook](docs/runbooks/aws-staging-bootstrap.md).

## Start the complete local staging stack

Prerequisites:

- Git
- Docker Desktop with Docker Compose v2 and at least 4 GB of memory available
- Node.js `24.18.0`
- Corepack with pnpm `11.21.0`

After cloning the repository, activate the pinned toolchain and install dependencies:

```bash
nvm install 24.18.0
nvm use 24.18.0
corepack enable
corepack prepare pnpm@11.21.0 --activate
pnpm install --frozen-lockfile
```

If Node is installed another way, confirm `node --version` prints `v24.18.0` before continuing. Then start everything with one command:

```bash
pnpm local:staging:up
```

Docker builds the production web/API images, starts PostgreSQL, Redis, LocalStack S3, Mailpit, and ClamAV, applies migrations, runs the idempotent seed, and waits for healthchecks. Open the status shell at [http://localhost:3000](http://localhost:3000), then verify it from the command line:

```bash
pnpm local:staging:check
```

Stop the stack without deleting data:

```bash
pnpm local:down
```

Local defaults work without a `.env` file. Copy `.env.example` to `.env` when you need port, credential, or development-runtime overrides; never commit `.env`.

## Repository map

- `apps/web` — Next.js App Router status shell; Server Components and the Node.js runtime by default.
- `apps/api` — NestJS HTTP API, dependency health probes, structured errors, request IDs, and OpenAPI.
- `packages/contracts` — shared Zod transport and audit conventions.
- `packages/api-client` — generated OpenAPI types and the typed web client.
- `packages/database` — Prisma schema, migrations, client, and seed.
- `packages/config` and `packages/ui` — validated environment configuration and shared presentation components.
- `infra/terraform` — unapplied, mocked-only AWS staging model.

The repository uses ESM and strict TypeScript throughout. Pinned foundation versions include Node `24.18.0`, pnpm `11.21.0`, Turbo `2.10.10`, Next.js `16.3.8`, React `19.2.8`, TypeScript `5.9.3`, NestJS `11.2.1`, Prisma `7.10.0`, Zod `4.4.3`, and Terraform `1.15.8`.

## Common workflows

```bash
pnpm dev                 # host-based web/API development; start dependencies first
pnpm check               # format, lint, type, unit test, build, OpenAPI, Terraform gates
pnpm test:integration    # integration tests; requires local dependencies
pnpm openapi:generate    # refresh checked-in API specification and generated types
pnpm openapi:check       # reject generated OpenAPI drift
pnpm infra:check         # mocked Terraform checks; never contacts AWS APIs
```

For the complete setup and recovery instructions, use the [local staging runbook](docs/runbooks/local-staging.md). Design boundaries and decisions are in the [architecture overview](docs/architecture.md) and [architecture decision records](docs/adr/).
