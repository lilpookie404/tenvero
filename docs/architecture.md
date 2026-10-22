# Tenvero architecture

Tenvero runs as one Next.js application in `apps/web`. Pages and client components remain separate from server modules, which own request handling, validation, authorization, and email delivery. Browser code never receives database credentials or raw authentication tokens.

`packages/database` owns Prisma schema, migrations, generated client, and PostgreSQL access. It does not own HTTP or UI policy. The health route checks PostgreSQL directly and returns a safe unavailable response on failure.

Local development runs PostgreSQL and Mailpit through Compose; the application runs directly through pnpm. Database migrations preserve append-only audit events plus identity, session, magic-link, property, tenancy, membership, and invitation records. Product flows using those records remain the next milestone.
