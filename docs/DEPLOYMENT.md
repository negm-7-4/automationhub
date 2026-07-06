# Deployment

## Option A — Docker Compose (self-hosted, all-in-one)

Brings up Postgres, Redis, n8n, the API, the web app and an nginx front proxy.

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # → SECRET_ENCRYPTION_KEY
docker compose up --build -d
```

The API container runs `prisma migrate deploy` on start (see `apps/api/docker-entrypoint.sh`).
Then create an n8n API key (http://localhost:5678 → Settings → n8n API), set `N8N_API_KEY` in `.env`,
and `docker compose up -d api`.

- App via proxy: `http://localhost:8080` (web + `/api` + `/socket.io` same-origin)
- Seed demo data: `docker compose exec api npx prisma db seed`

## Option B — Managed (Railway + Vercel)

**API + n8n + Postgres + Redis → Railway**

1. Create a Railway project; add **PostgreSQL** and **Redis** plugins.
2. Deploy `apps/api` using `apps/api/Dockerfile` (root build context). Set env from
   [ENVIRONMENT.md](ENVIRONMENT.md); `DATABASE_URL`/`REDIS_URL` come from the plugins.
3. Deploy **n8n** (official image) as a second service; point `N8N_BASE_URL` at its private URL and
   set `N8N_API_KEY`.
4. Migrations run automatically via the entrypoint.

**Web → Vercel**

- Root directory `apps/web`, build `npm run build`, output `dist`.
- Env: `VITE_API_URL` = the Railway API URL, `VITE_SOCKET_URL` = same, plus the OAuth client ids.

## Health checks

- Liveness: `GET /api/health`
- Readiness: `GET /api/health/ready` (checks Postgres + n8n reachability)

Point your platform's health probe at `/api/health/ready`.

## Production checklist

- [ ] Real 32-byte `SECRET_ENCRYPTION_KEY`; unique 32+ char JWT secrets
- [ ] `NODE_ENV=production` (enables secure cookies + strict Helmet CSP)
- [ ] `API_URL` / `WEB_URL` set to real origins (CORS + OAuth callbacks)
- [ ] OAuth callback URLs registered: `${API_URL}/api/auth/{google,github}/callback`
- [ ] Managed Postgres backups; persistent volume for the n8n container
- [ ] Rotate `N8N_API_KEY` and JWT secrets periodically
