# Local Development and Staging Runbook

This runbook covers the host development loop and the production-like local staging profile. It does not require an AWS account or cloud credentials.

## Prerequisites and pinned tools

- Docker Desktop with Compose v2; allocate at least 4 GB of memory because ClamAV can use up to 2 GB.
- Node.js `24.18.0` (the repository rejects Node 22 and other unsupported engines).
- pnpm `11.21.0`, activated through Corepack.
- Git.

With `nvm`, install/activate the exact Node release:

```bash
nvm install 24.18.0
nvm use 24.18.0
node --version
```

Expected Node output is `v24.18.0`. Enable Corepack and the repository's package manager:

```bash
corepack enable
corepack prepare pnpm@11.21.0 --activate
pnpm --version
pnpm install --frozen-lockfile
```

Expected pnpm output is `11.21.0`. Turbo `2.10.10` is a repository dependency and should be invoked through pnpm scripts, not installed globally.

## Environment setup

Compose defaults are safe for a single local checkout, so the staging stack needs no `.env` file. For host development or port overrides:

```bash
cp .env.example .env
```

Keep `.env` local. The example values are development-only credentials. Common overrides are `WEB_PORT`, `API_PORT`, `POSTGRES_PORT`, `REDIS_PORT`, `MINIO_API_PORT`, `MINIO_CONSOLE_PORT`, `SMTP_PORT`, `MAILPIT_HTTP_PORT`, and `CLAMAV_PORT`.

## Complete local staging

From the repository root, run the one-command path:

```bash
pnpm local:staging:up
```

This is equivalent to `docker compose --profile staging up --build -d --wait --wait-timeout 300`. It:

1. starts PostgreSQL, Redis, MinIO, Mailpit, and ClamAV;
2. creates the private local MinIO bucket;
3. builds the production migration, API, and standalone web images;
4. applies Prisma migrations and runs the idempotent seed;
5. waits for the API and web healthchecks.

Confirm the full path:

```bash
pnpm local:staging:check
docker compose --profile staging ps
```

Open the status shell at [http://localhost:3000](http://localhost:3000). Healthy endpoints are:

| Endpoint                                    | Purpose                                                 |
| ------------------------------------------- | ------------------------------------------------------- |
| `http://localhost:3000/api/health`          | web process health                                      |
| `http://localhost:4000/api/v1/health/live`  | API process liveness                                    |
| `http://localhost:4000/api/v1/health/ready` | PostgreSQL, Redis, MinIO, Mailpit, and ClamAV readiness |
| `http://localhost:4000/api/v1/meta`         | API version/runtime metadata                            |
| `http://localhost:4000/api/openapi.json`    | OpenAPI JSON                                            |
| `http://localhost:4000/api/docs`            | interactive API documentation                           |
| `http://localhost:9001`                     | MinIO console                                           |
| `http://localhost:8025`                     | Mailpit inbox                                           |

Stop containers while preserving project volumes:

```bash
pnpm local:down
```

## Host development loop

Start only the dependencies, verify them, migrate/seed, and then run the web/API watchers:

```bash
pnpm local:up
pnpm local:check
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The web runs on port `3000` and the API on `4000`. Re-running `pnpm db:seed` is safe. `pnpm test:integration` expects the same local dependencies and creates a temporary PostgreSQL database for migration/audit tests.

## Database and OpenAPI maintenance

Apply committed migrations and inspect their state:

```bash
pnpm db:migrate
pnpm --filter @tenvero/database exec prisma migrate status
```

After changing a controller or documented response, regenerate both artifacts:

```bash
pnpm openapi:generate
git diff -- packages/api-client/openapi packages/api-client/src/generated
pnpm openapi:check
```

Commit the OpenAPI document and generated types with the API change. Do not hand-edit either generated path.

## Local CI-equivalent checks

```bash
pnpm check
pnpm test:integration
```

`pnpm check` runs formatting, linting, strict type checking, unit tests, all builds, the OpenAPI drift gate, and mock-only Terraform checks. The infrastructure gate may download pinned Terraform/TFLint/Trivy container images when native tools are absent, but it does not call AWS APIs and needs no AWS credentials.

GitHub Actions additionally build and scan production images, scan history/dependencies/files/configuration, and repeat empty-database migration/seed integration checks. See `.github/workflows` for exact gates.

## Troubleshooting

### A service does not become healthy

ClamAV downloads/loads signatures and has a 90-second start period. Allow the full five-minute staging timeout, confirm Docker Desktop has enough memory, and inspect only this project:

```bash
docker compose --profile staging ps
docker compose --profile staging logs --tail=200 clamav api web migrate
pnpm local:check
```

### A host port is already in use

Set unused host ports in `.env`, then use matching origins for the smoke check:

```bash
WEB_PORT=3100 API_PORT=4100 pnpm local:staging:up
STAGING_WEB_ORIGIN=http://127.0.0.1:3100 STAGING_API_ORIGIN=http://127.0.0.1:4100 pnpm local:staging:check
```

Override any dependency port reported as occupied as well.

### Migration or seed fails

Inspect the one-shot migration container and database state:

```bash
docker compose --profile staging logs migrate
docker compose exec -T postgres psql -U tenvero -d tenvero -c 'select migration_name, finished_at from _prisma_migrations order by started_at;'
```

For disposable local data only, `pnpm local:reset` removes this Compose project's volumes. Confirm the active Compose project first with `docker compose ls`; never use a broad Docker prune.

### Clean, isolated verification

To avoid another checkout's containers and volumes, give Compose a unique explicit project name and unique host ports. Always repeat the same `-p` value during cleanup:

```bash
WEB_PORT=3100 API_PORT=4100 POSTGRES_PORT=55432 REDIS_PORT=56379 MINIO_API_PORT=59000 MINIO_CONSOLE_PORT=59001 SMTP_PORT=51025 MAILPIT_HTTP_PORT=58025 CLAMAV_PORT=53310 \
  docker compose -p tenvero-verify-unique --profile staging up --build -d --wait --wait-timeout 300
docker compose -p tenvero-verify-unique --profile staging ps
STAGING_WEB_ORIGIN=http://127.0.0.1:3100 STAGING_API_ORIGIN=http://127.0.0.1:4100 pnpm local:staging:check
docker compose -p tenvero-verify-unique --profile staging down --volumes --remove-orphans
```

Replace `tenvero-verify-unique` with a genuinely unique name. The final command removes only that explicit project's containers and volumes.
