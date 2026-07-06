<div align="center">

# ⚡ AutomationHub AI

**A production-grade workflow-automation SaaS, powered by self-hosted [n8n](https://n8n.io).**

Build, run, and monitor automations across 37+ services — with teams, secrets, API keys,
real-time execution monitoring, and a premium dashboard.

`NestJS` · `React 19` · `TypeScript` · `PostgreSQL` · `Prisma` · `Redis` · `BullMQ` · `Socket.IO` · `n8n` · `Docker`

</div>

---

## ✨ What it does

AutomationHub is a multi-tenant control plane on top of a self-hosted n8n engine. Users create
workflows in the platform; the platform **creates, updates, activates, deactivates and deletes** the
corresponding workflows in n8n over its REST API, then **monitors executions** (status, duration,
failures, retries) and streams live status to the UI over WebSockets.

| Area              | Highlights                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| **Auth**          | Email/password (argon2), JWT access + rotating refresh tokens, Google & GitHub OAuth                   |
| **Multi-tenancy** | Organizations as tenant root, role-based access (Owner/Admin/Member), tenant-scoped queries, audit log |
| **Workspace**     | Projects → Folders → Workflows, soft-delete, optimistic versioning + snapshots                         |
| **n8n engine**    | Full CRUD sync, activate/deactivate, webhook triggers, execution polling via BullMQ, retries           |
| **Executions**    | History, duration, logs, failure tracking, retry, real-time status via Socket.IO                       |
| **Security**      | AES-256-GCM secrets, hashed API keys, Helmet, CORS, rate limiting, Zod env validation                  |
| **Dashboard**     | Usage stats, success/failure rates, avg duration, 14-day trend chart, recent activity                  |
| **UX**            | Dark/light mode, command palette (⌘K), skeletons, empty states, Framer Motion, WCAG-minded             |

> **Phase 1 scope.** This is a complete, green vertical slice (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
> The visual node canvas (React Flow), the full connector implementations, AI agents/RAG, the
> marketplace, and Stripe billing are scaffolded in the schema and planned for Phase 2+.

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

**Demo account** (after `npm run db:seed`): `demo@automationhub.ai` / `Demo1234!`

## 🧑‍💻 Local development

```bash
npm install                 # install the workspace
npm run db:generate         # generate the Prisma client
# start Postgres + Redis + n8n only:
docker compose up -d postgres redis n8n
npm run db:migrate          # apply migrations
npm run db:seed             # demo data
npm run dev                 # api (:4000) + web (:5173) via Turborepo
```

## ✅ Quality gates

```bash
npm run typecheck   # tsc across all workspaces
npm run lint        # ESLint (flat config)
npm run test        # Jest (api) + Vitest (web)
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

## 📄 License

MIT © Mohamed Negm
