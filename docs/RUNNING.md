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

- App: http://localhost:8080 · n8n: http://localhost:5678 · API docs: http://localhost:4000/api/docs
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

### Adding a real n8n engine without Docker (proven path)

n8n installs and runs fine straight from npm — this gives Option B the full engine loop
(create → sync → activate → webhook → execution):

```bash
# 1. Install n8n outside the workspace (it's a large tree — keep it out of the monorepo)
npm i --prefix .localstack n8n

# 2. n8n's migrations contain UTF-8 characters; on Windows the default Postgres encoding is
#    WIN1252, so give n8n its own UTF8 database once:
#    CREATE DATABASE n8ndb WITH ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0;

# 3. Run it against that database (host must be 127.0.0.1 — n8n resolves `localhost` to ::1)
DB_TYPE=postgresdb DB_POSTGRESDB_HOST=127.0.0.1 DB_POSTGRESDB_DATABASE=n8ndb \
DB_POSTGRESDB_USER=automationhub DB_POSTGRESDB_PASSWORD=automationhub \
N8N_ENCRYPTION_KEY=<any-stable-string> N8N_SECURE_COOKIE=false N8N_PORT=5678 \
node .localstack/node_modules/n8n/bin/n8n start

# 4. First run: create the owner + an API key (UI at :5678, or POST /rest/owner/setup then
#    POST /rest/api-keys), put the key in .env as N8N_API_KEY and restart the API.
```

## Verifying it's live

```bash
curl localhost:4000/api/health/ready         # {"status":"ok","database":"up","n8n":"disabled|up"}
curl -XPOST localhost:4000/api/auth/login -H 'content-type: application/json' \
  -d '{"email":"demo@automationhub.ai","password":"Demo1234!"}'   # returns a JWT
curl localhost:4000/api/metrics | head       # Prometheus metrics
```
