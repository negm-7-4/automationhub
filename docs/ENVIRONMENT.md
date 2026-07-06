# Environment variables

All variables are validated at boot by `apps/api/src/config/env.validation.ts` (Zod). The API
**refuses to start** on invalid or missing required values. Copy `.env.example` → `.env`.

## Required

| Variable                | Description                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | PostgreSQL connection string                                                                                                                                        |
| `JWT_ACCESS_SECRET`     | ≥ 32 chars — signs access tokens                                                                                                                                    |
| `JWT_REFRESH_SECRET`    | ≥ 32 chars — signs/rotates refresh tokens                                                                                                                           |
| `COOKIE_SECRET`         | ≥ 16 chars — signs the refresh cookie                                                                                                                               |
| `SECRET_ENCRYPTION_KEY` | **exactly 64 hex chars (32 bytes)** — AES-256-GCM key for secrets/connections. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

## Defaulted

| Variable          | Default                  | Description                               |
| ----------------- | ------------------------ | ----------------------------------------- |
| `NODE_ENV`        | `development`            | `development` \| `test` \| `production`   |
| `PORT`            | `4000`                   | API port                                  |
| `API_URL`         | `http://localhost:4000`  | Public API URL (used for OAuth callbacks) |
| `WEB_URL`         | `http://localhost:5173`  | Web origin (CORS + OAuth redirect target) |
| `REDIS_URL`       | `redis://localhost:6379` | BullMQ + cache                            |
| `JWT_ACCESS_TTL`  | `900`                    | Access token lifetime (s)                 |
| `JWT_REFRESH_TTL` | `1209600`                | Refresh token lifetime (s)                |
| `N8N_BASE_URL`    | `http://localhost:5678`  | n8n REST base                             |
| `N8N_WEBHOOK_URL` | `http://localhost:5678`  | Base n8n uses for webhook URLs            |

## Optional integrations (feature-flagged)

Unset ⇒ the feature disables cleanly (no crash).

| Variable                                    | Enables                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| `N8N_API_KEY`                               | n8n orchestration (create/activate/monitor). Create it in n8n → Settings → n8n API |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth                                                                       |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth                                                                       |

## Frontend (Vite, build-time)

| Variable                                          | Description                                                     |
| ------------------------------------------------- | --------------------------------------------------------------- |
| `VITE_API_URL`                                    | API origin. Empty ⇒ same-origin `/api` (behind the nginx proxy) |
| `VITE_SOCKET_URL`                                 | Socket.IO origin. Empty ⇒ same-origin                           |
| `VITE_GOOGLE_CLIENT_ID` / `VITE_GITHUB_CLIENT_ID` | Show the matching OAuth button                                  |
