import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, RefreshCw } from 'lucide-react';
import { WorkflowStatus } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { WorkflowStatusBadge } from '@/components/status-badge';
import { ExecutionsTable } from '@/components/executions-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useWorkflow, useToggleWorkflow } from '@/hooks/use-workflows';
import {
  useExecutions,
  useRetryExecution,
  useRunWorkflow,
  useSyncExecutions,
} from '@/hooks/use-executions';
import { useExecutionSocket } from '@/hooks/use-execution-socket';

export function WorkflowDetailPage() {
  const { id = '' } = useParams();
  const workflow = useWorkflow(id);
  const toggle = useToggleWorkflow(id);
  const executions = useExecutions({ workflowId: id });
  const retry = useRetryExecution();
  const run = useRunWorkflow();
  const sync = useSyncExecutions();
  useExecutionSocket(id);

  const wf = workflow.data;

  const handleToggle = async (active: boolean) => {
    try {
      await toggle.mutateAsync(active);
      toast.success(active ? 'Workflow activated' : 'Workflow deactivated');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update workflow');
    }
  };

  const handleRun = async () => {
    try {
      await run.mutateAsync(id);
      toast.success('Run triggered');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to trigger run');
    }
  };

  if (workflow.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!wf) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">Workflow not found.</p>
        <Button asChild variant="link">
          <Link to="/workflows">Back to workflows</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Link
        to="/workflows"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Workflows
      </Link>

      <PageHeader
        title={wf.name}
        description={wf.description || 'No description'}
        actions={
          <>
            <Button variant="outline" onClick={() => sync.mutate(id)} disabled={sync.isPending}>
              {sync.isPending ? <Spinner /> : <RefreshCw className="h-4 w-4" />}
              Sync
            </Button>
            <Button onClick={handleRun} disabled={run.isPending}>
              {run.isPending ? <Spinner /> : <Play className="h-4 w-4" />}
              Run now
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <WorkflowStatusBadge status={wf.status} />
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {wf.active ? 'Active' : 'Inactive'}
                </span>
                <Switch
                  checked={wf.status === WorkflowStatus.ACTIVE}
                  onCheckedChange={handleToggle}
                  disabled={toggle.isPending}
                  aria-label="Toggle active"
                />
              </div>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Version</dt>
                <dd className="tabular-nums">v{wf.version}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">n8n id</dt>
                <dd className="max-w-[10rem] truncate font-mono text-xs">
                  {wf.n8nWorkflowId ?? 'not synced'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Created</dt>
                <dd>{new Date(wf.createdAt).toLocaleDateString()}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Recent executions</CardTitle>
          </CardHeader>
          <CardContent>
            <ExecutionsTable
              executions={executions.data?.items ?? []}
              loading={executions.isLoading}
              onRetry={(execId) => retry.mutate(execId)}
              retryingId={retry.isPending ? retry.variables : undefined}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
