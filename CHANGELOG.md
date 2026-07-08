# Changelog

All notable changes to AutomationHub AI.

## [2.0.0] — 2026-07-07 · Phase 2

### Added

- **Visual workflow builder** — React Flow (@xyflow/react) canvas with a categorized 40-node
  palette (37 connectors + 3 triggers), drag-and-drop, connection drawing, node config panel
  (rename/disable/parameters), undo/redo (50 steps), dagre auto-layout, minimap, keyboard
  shortcuts (⌘S/⌘Z/⌘⇧Z/Delete), optimistic-version save with 409 conflict handling, and a
  lazy-loaded `builder` bundle chunk.
- **AI workflow assistant** — `POST /api/ai/generate-workflow` + `explain-workflow` with
  OpenAI/Anthropic/Gemini fetch providers, strict JSON→Zod→allowlist validation, per-org
  `AiUsage` tracking, and a deterministic curated-template fallback (works with zero keys).
  Builder dialog with example prompts.
- **Marketplace & templates** — curated catalog + org-published ("team") workflows, search +
  category filters, template detail dialog, one-click instantiate through the existing
  plan-limit/n8n-sync create path, publish/unpublish with audit.
- **Stripe billing** — Checkout sessions, Customer Portal, signature-verified webhook
  (checkout.completed, subscription.updated/deleted, invoice.payment_failed) syncing the
  `Subscription` row; billing page with live usage bars vs `PLAN_LIMITS` and plan cards.
  Degrades gracefully with no Stripe key.
- **Notifications** — `Notification` model + endpoints (list/read/read-all), created on execution
  failure, workflow activation, member invite and billing events; realtime socket fan-out with
  Sonner toasts, topbar bell with unread badge, notifications page.
- **Workflow versioning UI** — list/get/restore endpoints (restore = append-only new version with
  audit), Versions tab with timeline + one-click restore.
- **Observability** — Prometheus `/api/metrics` (default + executions counter, workflow gauge,
  HTTP duration histogram via global interceptor), env-guarded OpenTelemetry tracing + Sentry,
  and a compose `observability` profile (Prometheus, Grafana + provisioned dashboard, Loki,
  otel-collector).
- **Audit log page** — full-width viewer over the audit trail with action badges.
- **Public landing page** — hero, live stats, feature grid, 37-connector wall, pricing from
  `PLAN_PRICING`, CTA; authenticated users redirect to the dashboard.
- 18 new API unit tests + 5 builder adapter round-trip tests (total: 32 API + 10 web).

### Changed

- `Workflow` gains `published`/`publishedAt` (+ index); migration `0002_phase2` also creates
  `notifications` and `ai_usage` tables.
- Executions record Prometheus metrics and emit failure notifications on state transitions.
- Sidebar/command palette gained Marketplace, Billing, Notifications and Audit entries.

## [1.0.0] — 2026-07-06 · Phase 1

Initial production vertical slice: multi-tenant auth (JWT + refresh rotation + Google/GitHub
OAuth), organizations/projects/folders, workflow CRUD fully synced to self-hosted n8n, execution
monitoring with BullMQ polling + retry + webhook receiver, AES-256-GCM secrets, hashed API keys,
connections catalog, realtime status via Socket.IO, dashboard analytics, Swagger docs, seeds,
Docker Compose stack (postgres/redis/n8n/api/web/nginx) and CI.
