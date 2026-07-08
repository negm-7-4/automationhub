import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { WorkflowDto, WorkflowGraph } from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function useWorkflowGraph(id: string) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['workflow-graph', orgId, id],
    queryFn: () => api.get<WorkflowGraph>(`/workflows/${id}/graph`),
    enabled: Boolean(orgId && id),
  });
}

export function useSaveWorkflowGraph(id: string) {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (input: { graph: WorkflowGraph; expectedVersion: number }) =>
      api.patch<WorkflowDto>(`/workflows/${id}`, input),
    onSuccess: (data) => {
      qc.setQueryData(['workflow', orgId, id], data);
      void qc.invalidateQueries({ queryKey: ['workflow-graph', orgId, id] });
      void qc.invalidateQueries({ queryKey: ['workflows', orgId] });
    },
  });
}
