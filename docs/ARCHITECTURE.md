# Architecture

## Overview

AutomationHub is a **multi-tenant control plane** over a self-hosted **n8n** engine. The NestJS API
owns identity, tenancy, the workspace tree and execution monitoring; n8n owns the actual workflow
runtime. They communicate over n8n's REST API and webhooks.

```
            ┌────────────┐   REST /api        ┌──────────────┐   REST /api/v1    ┌────────┐
  Browser ──►   Web (SPA) ├───────────────────►   NestJS API   ├──────────────────►  n8n   │
            │  React 19   │◄───── WebSocket ───┤  (control      │◄──── webhooks ────┤ engine │
            └────────────┘   Socket.IO        │   plane)       │                   └────────┘
                                              │   ├─ Postgres (Prisma)
                                              │   └─ Redis (BullMQ workers)
                                              └──────────────┘
```

## Backend modules (`apps/api/src`)

| Module                                 | Responsibility                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `config`                               | Zod-validated env (`env.validation.ts`), typed `AppConfig` with feature flags                                            |
| `prisma`                               | `PrismaService` + `TenantContextService` (AsyncLocalStorage)                                                             |
| `common`                               | Guards (`JwtAuth`, `Org`, `Roles`, `ApiKey`), decorators, Zod pipe, crypto (AES-256-GCM), audit, global exception filter |
| `auth`                                 | Register/login, JWT access + rotating refresh, Google/GitHub OAuth, session revocation                                   |
| `organizations`                        | Orgs, memberships, roles, invitations, plan quotas                                                                       |
| `projects`                             | Projects + folders (tenant-scoped, soft-delete)                                                                          |
| `n8n`                                  | `N8nClient` — typed REST client (create/update/delete/activate/deactivate, executions, webhook trigger)                  |
| `workflows`                            | Workflow CRUD synced to n8n, versioning + snapshots, import/export                                                       |
| `executions`                           | History, retry, webhook receiver, **BullMQ** monitor that polls n8n and emits realtime status                            |
| `secrets` / `api-keys` / `connections` | Encrypted secrets, hashed API keys, encrypted connector credentials                                                      |
| `dashboard`                            | Aggregated stats, execution trend, activity feed                                                                         |
| `realtime`                             | Socket.IO gateway (org + workflow rooms)                                                                                 |
| `health`                               | Liveness + readiness (db, n8n reachability)                                                                              |

## Multi-tenancy

`Organization` is the tenant root. Every tenant-scoped row carries `organizationId`. The
`OrgGuard` resolves the active organization (from the `X-Organization-Id` header, verified against
membership) and attaches it to the request + the AsyncLocalStorage tenant context. Every service
query is explicitly scoped by `organizationId` — transparent and type-safe rather than magic query
rewriting. Roles (`OWNER > ADMIN > MEMBER`) are enforced by `RolesGuard` using role precedence.

## Data model

Core aggregates (see `apps/api/prisma/schema.prisma`):

- **Identity**: `User`, `OAuthAccount`, `RefreshToken`
- **Tenancy**: `Organization`, `Membership`, `Invitation`, `Team`, `TeamMember`, `AuditLog`
- **Workspace**: `Project` → `Folder` → `Workflow` (+ `WorkflowVersion`)
- **Automation**: `Execution`, `Webhook`
- **Secrets/keys**: `Secret`, `ApiKey`, `Connection`
- **Billing**: `Subscription`

Conventions: soft-delete (`deletedAt`) on user-facing aggregates, optimistic `version` on
`Workflow`, JSONB workflow `graph`, composite indexes on `(organizationId, …)` hot paths.

## n8n integration & execution monitoring

1. Creating/activating a workflow calls `N8nClient` to sync it into n8n and stores `n8nWorkflowId`.
2. Inbound webhooks hit `POST /api/webhooks/n8n/:token`; the API records an `Execution` and forwards
   the payload to the n8n webhook trigger.
3. A **BullMQ** monitor job polls n8n (`GET /executions?workflowId=`), reconciles the local
   `Execution` row (status, duration, error), and emits `execution.status` over Socket.IO. It
   re-enqueues with a delay until the run reaches a terminal state.
4. Retries create a new `Execution` (mode `RETRY`) and re-trigger via the workflow's webhook.

When `N8N_API_KEY` is unset the client degrades gracefully (workflows stay `DRAFT`, no crash).

## Request flow

`Request → RequestContext (ALS) → ThrottlerGuard → JwtAuthGuard → OrgGuard → RolesGuard →
ZodValidationPipe → Controller → Service (tenant-scoped Prisma) → AuditService → Response`

Errors funnel through `AllExceptionsFilter` (maps Prisma errors → HTTP) into a consistent JSON body
with a correlation `requestId`.

## Frontend (`apps/web/src`)

- `lib/api.ts` — fetch client with single-flight refresh-on-401 and the `X-Organization-Id` header
- `stores/` — Zustand for auth (token in memory, active org persisted) and UI (theme, palette)
- `hooks/` — TanStack Query hooks per domain; `use-execution-socket` invalidates on live events
- `components/ui/` — shadcn/ui primitives; `pages/` — auth, dashboard, workflows, executions, connections, settings
