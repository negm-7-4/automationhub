<div align="center">

# ⚡ AutomationHub AI

**A production-grade workflow-automation SaaS, powered by self-hosted [n8n](https://n8n.io).**

Build, run, and monitor automations across 37+ services — with teams, secrets, API keys,
real-time execution monitoring, and a premium dashboard.

`NestJS` · `React 19` · `TypeScript` · `PostgreSQL` · `Prisma` · `Redis` · `BullMQ` · `Socket.IO` · `n8n` · `Docker`

</div>

---

![AutomationHub: visual workflow builder and execution dashboard](docs/cover.jpg)

## ✨ What it does

AutomationHub is a multi-tenant control plane on top of a self-hosted n8n engine. Users create
workflows in the platform; the platform **creates, updates, activates, deactivates and deletes** the
corresponding workflows in n8n over its REST API, then **monitors executions** (status, duration,
failures, retries) and streams live status to the UI over WebSockets.

| Area              | Highlights                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| **Auth**          | Email/password (argon2), JWT access + rotating refresh tokens, Google & GitHub OAuth, TOTP 2FA (MFA)          |
| **Multi-tenancy** | Organizations as tenant root, role-based access (Owner/Admin/Member), tenant-scoped queries, audit log        |
| **Workspace**     | Projects → Folders → Workflows, soft-delete, optimistic versioning + snapshots                                |
| **n8n engine**    | Full CRUD sync, activate/deactivate, webhook triggers, execution polling via BullMQ, retries                  |
| **Executions**    | History, duration, logs, failure tracking, retry, real-time status via Socket.IO                              |
| **Security**      | AES-256-GCM secrets, hashed API keys, Helmet, CORS, rate limiting, Zod env validation                         |
| **Builder**       | Visual React Flow canvas — 37+ connector palette, drag/connect/configure, undo/redo, auto-layout, AI generate |
| **AI assistant**  | Generate & explain workflows via OpenAI / Claude / Gemini (deterministic template fallback, usage tracking)   |
| **RAG grounding** | BM25 knowledge index over connectors, templates and the org's own workflows grounds every AI generation       |
| **Marketplace**   | Curated templates + team-published workflows; one-click instantiate into any project                          |
| **Billing**       | Stripe Checkout + Customer Portal + signature-verified webhooks; live usage vs plan limits                    |
| **Notifications** | Persistent + realtime (socket) notifications with bell, toasts, read state                                    |
| **Observability** | Prometheus /metrics, OTel tracing, Sentry, Grafana + Loki compose profile                                     |
| **Dashboard**     | Usage stats, success/failure rates, avg duration, 14-day trend chart, recent activity                         |
| **UX**            | Dark/light mode, command palette (⌘K), skeletons, empty states, Framer Motion, WCAG-minded                    |

> **Phase 3 shipped.** TOTP two-factor auth (QR provisioning, login challenge flow), Playwright E2E
> suite (real browser against the live stack, wired into CI with a Postgres service), RAG-grounded
> AI generation (BM25 retrieval over the workspace knowledge base), plus the full n8n loop proven
> live end-to-end: create → sync → activate → webhook fire → execution → sync-back.
> Phase 2 shipped visual builder (React Flow), AI assistant (OpenAI/Claude/Gemini), marketplace
> & templates, Stripe billing, realtime notifications, versioning + restore, audit log viewer,
> landing page, and the opt-in observability stack — all quality gates green.

## 🏗️ Monorepo layout

```
automationhub/
├─ apps/
│  ├─ api/        NestJS — REST + WebSocket + BullMQ workers + n8n orchestration
│  └─ web/        React 19 + Vite + Tailwind + shadcn/ui + Framer Motion
├─ packages/
│  ├─ shared/     Zod contracts, enums, DTO types, socket events (imported by api & web)
│  └─ config/     Shared tsconfig + ESLint presets
├─ docker/        nginx configs (web + front proxy)
├─ docker-compose.yml
└─ .github/workflows/ci.yml
```

## 🚀 Quick start (Docker — full stack)

```bash
cp .env.example .env
# generate a real 32-byte encryption key:
node -e "console.log('SECRET_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
# paste it into .env, then:
docker compose up --build
```

- App: **http://localhost:8080**
- n8n: **http://localhost:5678** → Settings → **n8n API** → create a key → set `N8N_API_KEY` in `.env` → `docker compose up -d api`
- API docs (Swagger): **http://localhost:4000/api/docs**

## 🔭 Observability (opt-in)

```bash
# Prometheus + Grafana (:3001, admin/admin) + Loki + OTel collector
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318 \
  docker compose --profile observability up --build
```

- Prometheus: **http://localhost:9090** · Grafana: **http://localhost:3001** (provisioned dashboard)
- Raw metrics: **http://localhost:4000/api/metrics**

## 🧑‍💻 Local development

Follow these steps in order:

```bash
# 1. Install dependencies
npm install

# 2. Start database and other services
docker compose up -d postgres redis n8n

# 3. Apply database migrations (creates tables)
npx dotenv -- npm run db:migrate

# 4. Seed the database with demo data
npx dotenv -- npm run db:seed

# 5. Start the development servers
npm run dev                 # Starts both api (:4000) and web (:5173). Must be run from the project root.
```

**Demo account** (after seeding): `demo@automationhub.ai` / `Demo1234!`

## ✅ Quality gates

```bash
npm run typecheck   # tsc across all workspaces
npm run lint        # ESLint (flat config)
npm run test        # Jest (api) + Vitest (web)
npm run test:e2e    # Playwright — real Chromium against the live stack (apps/web)
npm run build       # nest build + vite build
```

All gates are green and enforced in [CI](.github/workflows/ci.yml).

## 🧱 Tech stack

**Backend** — NestJS 11 · Prisma 6 · PostgreSQL · Redis · BullMQ · Socket.IO · Passport (JWT/Google/GitHub) · argon2 · Helmet · Swagger · pino
**Frontend** — React 19 · Vite 6 · TypeScript · TailwindCSS · shadcn/ui (Radix) · Framer Motion · TanStack Query · React Hook Form · Zod · Zustand · Recharts · cmdk · sonner
**Tooling** — Turborepo · npm workspaces · ESLint · Prettier · Husky · lint-staged · Commitlint · Jest · Vitest

## 📚 Docs

- [Architecture](docs/ARCHITECTURE.md) — modules, data model, n8n integration, request flow
- [Environment variables](docs/ENVIRONMENT.md)
- [Deployment](docs/DEPLOYMENT.md) — Docker, Railway, Vercel
- [ADRs](docs/ADR.md) — key architecture decisions
- [Changelog](CHANGELOG.md)

## 📄 License

MIT © Mohamed Negm
