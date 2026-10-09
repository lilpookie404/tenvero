# syntax=docker/dockerfile:1.7

ARG NODE_VERSION=24.18.0
ARG PNPM_VERSION=11.21.0

FROM node:${NODE_VERSION}-bookworm-slim AS toolchain
ARG PNPM_VERSION
ENV COREPACK_HOME=/corepack
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN apt-get update \
  && apt-get install --no-install-recommends --yes openssl \
  && rm -rf /var/lib/apt/lists/*
RUN mkdir -p "$COREPACK_HOME" "$PNPM_HOME" \
  && corepack enable --install-directory "$PNPM_HOME" pnpm \
  && corepack prepare pnpm@${PNPM_VERSION} --activate \
  && chown -R node:node "$COREPACK_HOME" "$PNPM_HOME"
WORKDIR /workspace

FROM toolchain AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc turbo.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/api-client/package.json packages/api-client/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/eslint-config/package.json packages/eslint-config/package.json
COPY packages/typescript-config/package.json packages/typescript-config/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

FROM dependencies AS build
COPY . .
RUN pnpm --filter @tenvero/api... --if-present build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm --filter @tenvero/api deploy --prod /runtime

FROM build AS migration
USER node
CMD ["sh", "-ec", "pnpm db:migrate && pnpm --filter @tenvero/database db:seed:runtime"]

FROM node:${NODE_VERSION}-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app
RUN apt-get update \
  && apt-get upgrade --no-install-recommends --yes \
  && rm -rf /var/lib/apt/lists/* \
  && rm -rf /usr/local/lib/node_modules/npm \
  && rm -f /usr/local/bin/npm /usr/local/bin/npx
COPY --from=build --chown=node:node /runtime/package.json ./package.json
COPY --from=build --chown=node:node /runtime/dist ./dist
COPY --from=build --chown=node:node /runtime/node_modules ./node_modules
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:4000/api/v1/health/live').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["node", "dist/main.js"]
