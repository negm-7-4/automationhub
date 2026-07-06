import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ExecutionDto, Paginated } from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function useExecutions(
  params: { workflowId?: string; status?: string; page?: number } = {},
) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  const search = new URLSearchParams();
  if (params.workflowId) search.set('workflowId', params.workflowId);
  if (params.status) search.set('status', params.status);
  if (params.page) search.set('page', String(params.page));
  const qs = search.toString();

  return useQuery({
    queryKey: ['executions', orgId, params],
    queryFn: () => api.get<Paginated<ExecutionDto>>(`/executions${qs ? `?${qs}` : ''}`),
    enabled: Boolean(orgId),
  });
}

export function useRetryExecution() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (id: string) => api.post<ExecutionDto>(`/executions/${id}/retry`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['executions', orgId] }),
  });
}

export function useSyncExecutions() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (workflowId: string) =>
      api.post<{ synced: number }>(`/executions/sync/${workflowId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['executions', orgId] }),
  });
}

export function useRunWorkflow() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (workflowId: string) =>
      api.post<ExecutionDto>(`/executions/run/${workflowId}`, { input: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['executions', orgId] }),
  });
}
