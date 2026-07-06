import { useState } from 'react';
import { ExecutionStatus } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { ExecutionsTable } from '@/components/executions-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useExecutions, useRetryExecution } from '@/hooks/use-executions';
import { useExecutionSocket } from '@/hooks/use-execution-socket';

const FILTERS = [
  { label: 'All', value: undefined },
  { label: 'Success', value: ExecutionStatus.SUCCESS },
  { label: 'Failed', value: ExecutionStatus.FAILED },
  { label: 'Running', value: ExecutionStatus.RUNNING },
] as const;

export function ExecutionsPage() {
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const executions = useExecutions({ status, page });
  const retry = useRetryExecution();
  useExecutionSocket();

  const data = executions.data;

  return (
    <div>
      <PageHeader title="Executions" description="Monitor every run across your workflows." />

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.label}
            variant={status === f.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          <ExecutionsTable
            executions={data?.items ?? []}
            loading={executions.isLoading}
            showWorkflow
            onRetry={(id) => retry.mutate(id)}
            retryingId={retry.isPending ? retry.variables : undefined}
          />
          {data && data.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Page {data.page} of {data.totalPages} · {data.total} total
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
