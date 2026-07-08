import { useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { ActivityDto } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

function useAuditLog() {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['audit', orgId],
    queryFn: () => api.get<ActivityDto[]>('/dashboard/activity?limit=100'),
    enabled: Boolean(orgId),
  });
}

function actionTone(action: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (action.includes('DELETED') || action.includes('REVOKED') || action.includes('FAILED')) {
    return 'destructive';
  }
  if (action.includes('CREATED') || action.includes('ACTIVATED') || action.includes('PUBLISHED')) {
    return 'default';
  }
  return 'secondary';
}

export function AuditPage() {
  const audit = useAuditLog();
  const items = audit.data ?? [];

  return (
    <div>
      <PageHeader
        title="Audit log"
        description="Every security-relevant action in your organization, newest first."
      />

      {audit.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit events yet"
          description="Actions like creating workflows, inviting members and rotating keys are recorded here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Action</th>
                <th className="px-4 py-2.5 font-medium">Target</th>
                <th className="px-4 py-2.5 font-medium">Actor</th>
                <th className="px-4 py-2.5 text-right font-medium">When</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-accent/40">
                  <td className="px-4 py-2.5">
                    <Badge variant={actionTone(item.action)} className="font-mono text-[10px]">
                      {item.action}
                    </Badge>
                  </td>
                  <td className="max-w-[16rem] truncate px-4 py-2.5">
                    <span className="text-muted-foreground">{item.targetType}</span>
                    {item.targetName ? ` · ${item.targetName}` : ''}
                  </td>
                  <td className="px-4 py-2.5">{item.actorName}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground">
                    {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
