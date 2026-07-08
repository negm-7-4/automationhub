import { History, RotateCcw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/empty-state';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useWorkflowVersions, useRestoreWorkflowVersion } from '@/hooks/use-workflows';

export function VersionsPanel({ workflowId }: { workflowId: string }) {
  const versions = useWorkflowVersions(workflowId);
  const restore = useRestoreWorkflowVersion(workflowId);

  const handleRestore = async (version: number) => {
    try {
      await restore.mutateAsync(version);
      toast.success(`Restored v${version} as a new version`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Restore failed');
    }
  };

  if (versions.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (!versions.data?.length) {
    return (
      <EmptyState
        icon={History}
        title="No versions yet"
        description="Every time you save the workflow graph, a snapshot is stored here."
      />
    );
  }

  return (
    <ol className="relative space-y-3 border-l pl-6">
      {versions.data.map((v) => (
        <li key={v.id} className="relative">
          <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-background bg-primary" />
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium tabular-nums">v{v.version}</span>
                {v.isCurrent && <Badge variant="secondary">Current</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">
                {v.nodeCount} nodes · {v.createdByName ?? 'System'} ·{' '}
                {formatDistanceToNow(new Date(v.createdAt), { addSuffix: true })}
              </p>
            </div>
            {!v.isCurrent && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleRestore(v.version)}
                disabled={restore.isPending}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restore
              </Button>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
