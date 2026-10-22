# Local development

```bash
cp .env.example .env
corepack pnpm local:up
corepack pnpm local:check
corepack pnpm db:migrate
corepack pnpm dev
```

Open the app at http://localhost:3000 and Mailpit at http://localhost:8025. Run database integration tests with `corepack pnpm --filter @tenvero/database test:integration`.

Stop services with `corepack pnpm local:down`. `corepack pnpm local:reset` removes local volumes and therefore local database and email data.
