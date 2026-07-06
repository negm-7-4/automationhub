import { RotateCcw } from 'lucide-react';
import type { ExecutionDto } from '@automationhub/shared';
import { ExecutionStatus } from '@automationhub/shared';
import { formatDuration } from '@/lib/utils';
import { ExecutionStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  executions: ExecutionDto[];
  loading?: boolean;
  showWorkflow?: boolean;
  onRetry?: (id: string) => void;
  retryingId?: string;
}

export function ExecutionsTable({ executions, loading, showWorkflow, onRetry, retryingId }: Props) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (executions.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">No executions recorded yet.</p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-xs text-muted-foreground">
          <tr>
            {showWorkflow && <th className="px-4 py-2 text-left font-medium">Workflow</th>}
            <th className="px-4 py-2 text-left font-medium">Status</th>
            <th className="px-4 py-2 text-left font-medium">Duration</th>
            <th className="px-4 py-2 text-left font-medium">Started</th>
            <th className="px-4 py-2 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {executions.map((exec) => (
            <tr key={exec.id} className="transition-colors hover:bg-muted/30">
              {showWorkflow && (
                <td className="max-w-[14rem] truncate px-4 py-2.5 font-medium">
                  {exec.workflowName}
                </td>
              )}
              <td className="px-4 py-2.5">
                <ExecutionStatusBadge status={exec.status} />
                {exec.error && (
                  <p className="mt-0.5 max-w-[16rem] truncate text-xs text-destructive">
                    {exec.error}
                  </p>
                )}
              </td>
              <td className="px-4 py-2.5 tabular-nums text-muted-foreground">
                {formatDuration(exec.durationMs)}
              </td>
              <td className="px-4 py-2.5 text-muted-foreground">
                {new Date(exec.startedAt).toLocaleString()}
              </td>
              <td className="px-4 py-2.5 text-right">
                {onRetry && exec.status === ExecutionStatus.FAILED && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onRetry(exec.id)}
                    disabled={retryingId === exec.id}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
