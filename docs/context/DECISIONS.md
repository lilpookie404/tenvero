# Tenvero decisions

## Confirmed

- The project is named **Tenvero**.
- The application uses one Next.js application backed by PostgreSQL and Prisma. It replaced the former split application topology while preserving database migration history.
- Local development uses PostgreSQL and Mailpit. Application code runs directly through pnpm.
- The first product milestone remains a private shared tenancy workspace.
- Administrator legal-knowledge functionality, AI features, and a formal roadmap are deferred.

## Open questions

- Define authorization, privacy, retention, and break-glass policy before exposing tenancy workflows.
- Decide any additional audit tamper-evidence needs before using audit data as dispute evidence.
