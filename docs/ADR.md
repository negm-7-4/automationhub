# Architecture Decision Records

Concise records of the decisions that shaped AutomationHub. Newest last.

---

## ADR-001 — npm workspaces instead of pnpm

**Status:** Accepted (2026-07-04)

pnpm was the first choice, but enabling it via Corepack requires writing to
`C:\Program Files\nodejs` (EPERM without admin) on the primary dev machine. npm workspaces +
Turborepo deliver the same DX (single lockfile, task graph, remote-cacheable pipelines) with zero
install friction, and were already proven green on a sibling project. Revisit only if phantom
dependency isolation becomes a real problem.

## ADR-002 — n8n as the execution engine, platform as control plane

**Status:** Accepted (2026-07-04)

We do not build a workflow runtime. AutomationHub owns identity, tenancy, authorization, metadata,
versioning, quotas and observability; the self-hosted n8n instance owns execution. Integration is
n8n's public REST API (`X-N8N-API-KEY`) for workflow CRUD/activation and execution reads, plus
public webhook URLs for triggering. Executions are reconciled by a BullMQ poller because n8n has no
native outbound event stream for completion — polling with a bounded retry budget (20 polls × 3 s)
is the simplest correct design.

## ADR-003 — Explicit tenant scoping over Prisma middleware magic

**Status:** Accepted (2026-07-04)

Every tenant-scoped query includes `organizationId` (and `deletedAt: null` via the `notDeleted`
helper) explicitly in the `where` clause, enforced by code review + service conventions, with
AsyncLocalStorage carrying ambient context for audit/correlation only. Query-rewriting client
extensions were rejected: they are invisible at the call site, hard to type, and impossible to
verify without a live database in this environment.

## ADR-004 — Zod as the single validation contract

**Status:** Accepted (2026-07-04)

All request/response contracts live in `packages/shared` as Zod schemas with inferred types. The
API validates via a `ZodValidationPipe`; the web forms validate with the same schemas through
`@hookform/resolvers`. One source of truth, zero drift between client and server rules.

## ADR-005 — Graph shape: n8n-native, connections keyed by node NAME

**Status:** Accepted (2026-07-07)

`Workflow.graph` stores the n8n wire format directly (`nodes[]` with `position: [x, y]` tuples,
`connections` keyed by source node _name_). The React Flow builder converts to/from its own model
through a pure adapter (`graph-adapter.ts`) covered by round-trip tests. Storing n8n's format means
imports/exports and the n8n sync never need translation; the UI pays the (small) adapter cost.

## ADR-006 — AI providers behind a fetch-based abstraction with a deterministic fallback

**Status:** Accepted (2026-07-07)

OpenAI, Anthropic and Gemini are called over plain `fetch` (no SDK dependencies) behind a
`AiCompletionProvider` interface; the active provider resolves from configured keys
(anthropic → openai → gemini) or `AI_PROVIDER`. Model output is parsed, schema-validated and
node-type-allowlisted before it ever reaches the builder. When no key is configured or output is
unusable, generation falls back to keyword-matching the curated template catalog — the feature
always works, deterministically, with no key.

## ADR-007 — Stripe webhooks with Nest rawBody; billing degrades to read-only

**Status:** Accepted (2026-07-07)

`NestFactory.create(..., { rawBody: true })` preserves the raw request body so
`stripe.webhooks.constructEvent` can verify signatures without disturbing the global JSON pipeline.
With no `STRIPE_SECRET_KEY`, `GET /billing` still serves plan + usage (from `PLAN_LIMITS`), while
checkout/portal/webhook return 503 — the app is fully usable without Stripe, and plans can be
managed manually.

## ADR-008 — Observability is opt-in and env-guarded

**Status:** Accepted (2026-07-07)

Prometheus metrics are always on (cheap, in-process, `/api/metrics`). OpenTelemetry and Sentry
initialize only when `OTEL_EXPORTER_OTLP_ENDPOINT` / `SENTRY_DSN` are set, via lazy `require` so
the heavy SDKs are never loaded in dev/test. The Prometheus/Grafana/Loki/otel-collector services
sit behind a compose `observability` profile so `docker compose up` stays lean by default.

## ADR-009 — Marketplace community items stay org-scoped

**Status:** Accepted (2026-07-07)

"Publishing" a workflow shares it as a **team template inside the same organization**, not across
tenants. Cross-tenant sharing would leak workflow names/graphs between customers and require a
moderation story; org-scoped templates deliver the reuse value with zero tenancy risk. The curated
catalog (37+ connectors, 19 templates) is global and static from `packages/shared`.
