// ---------------------------------------------------------------------------
// API response DTO shapes. These are the serialized contracts the web client
// consumes; the API maps Prisma models to these (never leaking secret fields).
// ---------------------------------------------------------------------------
import type {
  ConnectionStatus,
  ExecutionMode,
  ExecutionStatus,
  MembershipRole,
  PlanTier,
  SubscriptionStatus,
  WorkflowStatus,
} from './enums';
import type { WorkflowGraph } from './schemas/workflow';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  totpEnabled: boolean;
  createdAt: string;
}

/** Returned by login instead of tokens when the account has MFA enabled. */
export interface MfaChallengeDto {
  mfaRequired: true;
  /** Short-lived token proving the password step succeeded. */
  mfaToken: string;
}

export interface MfaSetupDto {
  /** Base32 secret for manual entry into an authenticator app. */
  secret: string;
  /** otpauth:// URI for QR provisioning. */
  otpauthUrl: string;
}

export interface AuthTokensDto {
  accessToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
}

export interface AuthResultDto extends AuthTokensDto {
  user: UserDto;
  organization: OrganizationDto;
}

export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  role: MembershipRole;
  plan: PlanTier;
  createdAt: string;
}

export interface MembershipDto {
  id: string;
  role: MembershipRole;
  user: UserDto;
  createdAt: string;
}

export interface ProjectDto {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  workflowCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FolderDto {
  id: string;
  name: string;
  projectId: string;
  parentId: string | null;
  createdAt: string;
}

export interface WorkflowDto {
  id: string;
  name: string;
  description: string | null;
  status: WorkflowStatus;
  projectId: string;
  folderId: string | null;
  n8nWorkflowId: string | null;
  version: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastExecutionAt: string | null;
}

export interface ExecutionDto {
  id: string;
  workflowId: string;
  workflowName: string;
  status: ExecutionStatus;
  mode: ExecutionMode;
  durationMs: number | null;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
  n8nExecutionId: string | null;
}

export interface SecretDto {
  id: string;
  key: string;
  description: string | null;
  /** Masked preview only — plaintext never leaves the server. */
  preview: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeyDto {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  /** Full plaintext token — returned ONLY once, at creation time. */
  token?: string;
}

export interface ConnectionDto {
  id: string;
  name: string;
  connectorId: string;
  status: ConnectionStatus;
  createdAt: string;
}

export interface SubscriptionDto {
  plan: PlanTier;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
}

export interface DashboardStatsDto {
  workflowCount: number;
  activeWorkflowCount: number;
  executionCount: number;
  successCount: number;
  failureCount: number;
  successRate: number;
  failureRate: number;
  avgDurationMs: number;
  executionsToday: number;
}

export interface ExecutionTrendPointDto {
  date: string;
  success: number;
  failed: number;
}

export interface ActivityDto {
  id: string;
  action: string;
  actorName: string;
  targetType: string;
  targetName: string | null;
  createdAt: string;
}

export interface ApiErrorDto {
  statusCode: number;
  message: string | string[];
  error: string;
}

// --- Phase 2 DTOs -----------------------------------------------------------

export interface MarketplaceItemDto {
  /** Curated items use the WORKFLOW_TYPES id; community items the workflow id. */
  id: string;
  source: 'curated' | 'community';
  name: string;
  description: string | null;
  connectors: string[];
  nodeCount: number;
  /** Publisher org name — community items only. */
  publisherName: string | null;
  publishedAt: string | null;
}

export interface WorkflowVersionDto {
  id: string;
  version: number;
  nodeCount: number;
  createdByName: string | null;
  createdAt: string;
  /** True when this snapshot is the live workflow version. */
  isCurrent: boolean;
}

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

export interface NotificationListDto {
  items: NotificationDto[];
  unreadCount: number;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface BillingUsageDto {
  workflows: { used: number; limit: number };
  executionsThisMonth: { used: number; limit: number };
  members: { used: number; limit: number };
  secrets: { used: number; limit: number };
}

export interface BillingInfoDto {
  plan: PlanTier;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  /** Whether Stripe is configured server-side (checkout/portal available). */
  stripeEnabled: boolean;
  usage: BillingUsageDto;
}

export interface CheckoutSessionDto {
  url: string;
}

export interface AiGenerateResultDto {
  graph: WorkflowGraph;
  provider: string;
  summary: string;
}

/** One retrieval hit from the workspace knowledge base (RAG). */
export interface KnowledgeMatchDto {
  id: string;
  kind: 'connector' | 'template' | 'workflow';
  title: string;
  snippet: string;
  score: number;
}

export interface AiExplainResultDto {
  explanation: string;
  provider: string;
}

export interface AiUsageDto {
  provider: string;
  operation: string;
  inputTokens: number;
  outputTokens: number;
  createdAt: string;
}
