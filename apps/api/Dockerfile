# ---------------------------------------------------------------------------
# AutomationHub API — multi-stage build (Debian slim for argon2 prebuilts).
# Build context is the monorepo root.
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV HUSKY=0

# Install workspace manifests first for cached dependency installs.
COPY package.json package-lock.json turbo.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/config/package.json ./packages/config/
COPY apps/api/package.json ./apps/api/
RUN npm ci

# Copy sources and build the shared package + API (with Prisma client).
COPY packages ./packages
COPY apps/api ./apps/api
RUN npm run build --workspace @automationhub/shared \
  && npm run db:generate --workspace @automationhub/api \
  && npm run build --workspace @automationhub/api

# --- Runtime -------------------------------------------------------------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production HUSKY=0

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
RUN npm ci --omit=dev --workspace @automationhub/api --workspace @automationhub/shared \
  && npm cache clean --force

# Compiled output, shared dist and Prisma schema/migrations + generated client.
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY apps/api/docker-entrypoint.sh ./apps/api/docker-entrypoint.sh
RUN chmod +x ./apps/api/docker-entrypoint.sh

WORKDIR /app/apps/api
EXPOSE 4000
ENTRYPOINT ["./docker-entrypoint.sh"]
