# ---------------------------------------------------------------------------
# AutomationHub Web — build the Vite bundle, serve it with nginx.
# Build context is the monorepo root.
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV HUSKY=0
ARG VITE_API_URL=""
ARG VITE_SOCKET_URL=""
ARG VITE_GOOGLE_CLIENT_ID=""
ARG VITE_GITHUB_CLIENT_ID=""
ENV VITE_API_URL=$VITE_API_URL \
    VITE_SOCKET_URL=$VITE_SOCKET_URL \
    VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID \
    VITE_GITHUB_CLIENT_ID=$VITE_GITHUB_CLIENT_ID

COPY package.json package-lock.json turbo.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/config/package.json ./packages/config/
COPY apps/web/package.json ./apps/web/
RUN npm ci

COPY packages ./packages
COPY apps/web ./apps/web
RUN npm run build --workspace @automationhub/shared && npm run build --workspace @automationhub/web

# --- Runtime -------------------------------------------------------------
FROM nginx:1.27-alpine AS runner
COPY docker/nginx.web.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
