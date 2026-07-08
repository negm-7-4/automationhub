// ---------------------------------------------------------------------------
// Shared enums. Declared as `as const` maps + union types so they are usable
// as runtime values in both the NestJS (CJS) and Vite (ESM) worlds, and kept
// 1:1 in sync with the Prisma enums of the same name.
// ---------------------------------------------------------------------------

export const MembershipRole = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
} as const;
export type MembershipRole = (typeof MembershipRole)[keyof typeof MembershipRole];

/** Role precedence for authorization checks (higher = more privileged). */
export const ROLE_RANK: Record<MembershipRole, number> = {
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

export const WorkflowStatus = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  ERROR: 'ERROR',
} as const;
export type WorkflowStatus = (typeof WorkflowStatus)[keyof typeof WorkflowStatus];

export const ExecutionStatus = {
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  CANCELED: 'CANCELED',
  WAITING: 'WAITING',
  RETRYING: 'RETRYING',
} as const;
export type ExecutionStatus = (typeof ExecutionStatus)[keyof typeof ExecutionStatus];

/** Execution statuses that represent a finished run (no further polling). */
export const TERMINAL_EXECUTION_STATUSES: readonly ExecutionStatus[] = [
  ExecutionStatus.SUCCESS,
  ExecutionStatus.FAILED,
  ExecutionStatus.CANCELED,
];

export const ExecutionMode = {
  MANUAL: 'MANUAL',
  TRIGGER: 'TRIGGER',
  WEBHOOK: 'WEBHOOK',
  SCHEDULE: 'SCHEDULE',
  RETRY: 'RETRY',
} as const;
export type ExecutionMode = (typeof ExecutionMode)[keyof typeof ExecutionMode];

export const PlanTier = {
  FREE: 'FREE',
  PRO: 'PRO',
  TEAM: 'TEAM',
} as const;
export type PlanTier = (typeof PlanTier)[keyof typeof PlanTier];

export const SubscriptionStatus = {
  ACTIVE: 'ACTIVE',
  TRIALING: 'TRIALING',
  PAST_DUE: 'PAST_DUE',
  CANCELED: 'CANCELED',
  INCOMPLETE: 'INCOMPLETE',
} as const;
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const ConnectionStatus = {
  CONNECTED: 'CONNECTED',
  DISCONNECTED: 'DISCONNECTED',
  ERROR: 'ERROR',
} as const;
export type ConnectionStatus = (typeof ConnectionStatus)[keyof typeof ConnectionStatus];

export const AuditAction = {
  USER_REGISTERED: 'USER_REGISTERED',
  USER_LOGGED_IN: 'USER_LOGGED_IN',
  ORG_CREATED: 'ORG_CREATED',
  MEMBER_INVITED: 'MEMBER_INVITED',
  MEMBER_ROLE_CHANGED: 'MEMBER_ROLE_CHANGED',
  PROJECT_CREATED: 'PROJECT_CREATED',
  WORKFLOW_CREATED: 'WORKFLOW_CREATED',
  WORKFLOW_UPDATED: 'WORKFLOW_UPDATED',
  WORKFLOW_ACTIVATED: 'WORKFLOW_ACTIVATED',
  WORKFLOW_DEACTIVATED: 'WORKFLOW_DEACTIVATED',
  WORKFLOW_DELETED: 'WORKFLOW_DELETED',
  WORKFLOW_PUBLISHED: 'WORKFLOW_PUBLISHED',
  WORKFLOW_UNPUBLISHED: 'WORKFLOW_UNPUBLISHED',
  WORKFLOW_RESTORED: 'WORKFLOW_RESTORED',
  TEMPLATE_USED: 'TEMPLATE_USED',
  AI_WORKFLOW_GENERATED: 'AI_WORKFLOW_GENERATED',
  SUBSCRIPTION_CHANGED: 'SUBSCRIPTION_CHANGED',
  EXECUTION_RETRIED: 'EXECUTION_RETRIED',
  SECRET_CREATED: 'SECRET_CREATED',
  SECRET_DELETED: 'SECRET_DELETED',
  APIKEY_CREATED: 'APIKEY_CREATED',
  APIKEY_REVOKED: 'APIKEY_REVOKED',
  CONNECTION_CREATED: 'CONNECTION_CREATED',
  CONNECTION_DELETED: 'CONNECTION_DELETED',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

/** Per-plan quotas enforced in the API (Phase 1 in-app limits). */
export const PLAN_LIMITS: Record<
  PlanTier,
  { workflows: number; executionsPerMonth: number; members: number; secrets: number }
> = {
  FREE: { workflows: 5, executionsPerMonth: 1_000, members: 3, secrets: 10 },
  PRO: { workflows: 50, executionsPerMonth: 50_000, members: 15, secrets: 100 },
  TEAM: { workflows: 500, executionsPerMonth: 1_000_000, members: 100, secrets: 1_000 },
};

/** Display pricing (USD/month) — the billing source of truth is Stripe prices. */
export const PLAN_PRICING: Record<PlanTier, number> = {
  FREE: 0,
  PRO: 29,
  TEAM: 99,
};

export const NotificationType = {
  EXECUTION_FAILED: 'EXECUTION_FAILED',
  WORKFLOW_ACTIVATED: 'WORKFLOW_ACTIVATED',
  MEMBER_INVITED: 'MEMBER_INVITED',
  SUBSCRIPTION_CHANGED: 'SUBSCRIPTION_CHANGED',
  SYSTEM: 'SYSTEM',
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const NotificationLevel = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
} as const;
export type NotificationLevel = (typeof NotificationLevel)[keyof typeof NotificationLevel];

export const AiProvider = {
  OPENAI: 'openai',
  ANTHROPIC: 'anthropic',
  GEMINI: 'gemini',
  /** Deterministic template-based generation when no API key is configured. */
  FALLBACK: 'fallback',
} as const;
export type AiProvider = (typeof AiProvider)[keyof typeof AiProvider];
