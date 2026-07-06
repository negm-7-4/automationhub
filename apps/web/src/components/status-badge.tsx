import { ExecutionStatus, WorkflowStatus } from '@automationhub/shared';
import type {
  ExecutionStatus as ExecStatus,
  WorkflowStatus as WfStatus,
} from '@automationhub/shared';
import { Badge } from '@/components/ui/badge';

type Variant = 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline';

const WORKFLOW_MAP: Record<WfStatus, { label: string; variant: Variant }> = {
  [WorkflowStatus.DRAFT]: { label: 'Draft', variant: 'secondary' },
  [WorkflowStatus.ACTIVE]: { label: 'Active', variant: 'success' },
  [WorkflowStatus.INACTIVE]: { label: 'Inactive', variant: 'outline' },
  [WorkflowStatus.ERROR]: { label: 'Error', variant: 'destructive' },
};

const EXECUTION_MAP: Record<ExecStatus, { label: string; variant: Variant }> = {
  [ExecutionStatus.PENDING]: { label: 'Pending', variant: 'secondary' },
  [ExecutionStatus.RUNNING]: { label: 'Running', variant: 'default' },
  [ExecutionStatus.SUCCESS]: { label: 'Success', variant: 'success' },
  [ExecutionStatus.FAILED]: { label: 'Failed', variant: 'destructive' },
  [ExecutionStatus.CANCELED]: { label: 'Canceled', variant: 'outline' },
  [ExecutionStatus.WAITING]: { label: 'Waiting', variant: 'warning' },
  [ExecutionStatus.RETRYING]: { label: 'Retrying', variant: 'warning' },
};

export function WorkflowStatusBadge({ status }: { status: WfStatus }) {
  const { label, variant } = WORKFLOW_MAP[status];
  return <Badge variant={variant}>{label}</Badge>;
}

export function ExecutionStatusBadge({ status }: { status: ExecStatus }) {
  const { label, variant } = EXECUTION_MAP[status];
  return <Badge variant={variant}>{label}</Badge>;
}
