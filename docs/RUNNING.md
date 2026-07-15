# Running AutomationHub for real

Two ways to run the full application locally. Both use the same code — the only
difference is how the infra (Postgres, Redis, n8n) is provided.

## Option A — Docker (complete stack, includes the n8n engine) ✅ recommended

This is the real, production-shaped stack: Postgres + Redis + **n8n** + API + web + nginx.

```bash
cp .env.example .env
node -e "console.log('SECRET_ENCRYPTION_KEY='+require('crypto').randomBytes(32).toString('hex'))"  # paste into .env
docker compose up --build
```

- App: http://localhost:8080  ·  n8n: http://localhost:5678  ·  API docs: http://localhost:4000/api/docs
- In n8n → **Settings → n8n API** create an API key, set `N8N_API_KEY` in `.env`, then `docker compose up -d api`.
- Now workflow activation/execution is fully live: creating a workflow in the platform
  creates it in n8n; activating it activates it in n8n; executions are synced back.
- Optional observability stack: `docker compose --profile observability up` (Prometheus :9090, Grafana :3001, Loki, OTel collector).

> On Windows, Docker Desktop needs a one-time elevation (UAC) to start its engine service.

## Option B — Docker-free (Postgres + API + web, no n8n engine)

Runs everything except the n8n engine using an embedded PostgreSQL binary. Handy on
machines without Docker. n8n sync is disabled (activation returns a clear 503) but every
other feature — auth, orgs, projects, the visual **builder**, marketplace, billing,
AI assistant (template fallback), notifications, versioning, audit, dashboard — is fully live.

```bash
# 1. a real Postgres via an embedded binary (no Docker, no admin)
mkdir -p .localstack && cd .localstack && npm init -y && npm i embedded-postgres
# start it with a tiny script that calls new EmbeddedPostgres({ port:5432, user/password 'automationhub' }).start()

# 2. apps/api/.env  →  DATABASE_URL=postgresql://automationhub:automationhub@localhost:5432/automationhub?schema=public
#    (Redis optional — the queue degrades gracefully; REDIS_URL can point at a down Redis)

# 3. migrate + seed + run
npm run db:deploy --workspace @automationhub/api
npm run db:seed   --workspace @automationhub/api      # demo@automationhub.ai / Demo1234!
node apps/api/dist/main.js    # API on :4000  (or: npm run dev --workspace @automationhub/api)
npm run dev --workspace @automationhub/web            # web on :5173
```

Then open http://localhost:5173 and sign in with the demo account.

## Verifying it's live

```bash
curl localhost:4000/api/health/ready         # {"status":"ok","database":"up","n8n":"disabled|up"}
curl -XPOST localhost:4000/api/auth/login -H 'content-type: application/json' \
  -d '{"email":"demo@automationhub.ai","password":"Demo1234!"}'   # returns a JWT
curl localhost:4000/api/metrics | head       # Prometheus metrics
```
