import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateWorkflowInput,
  UpdateWorkflowInput,
  WorkflowDto,
  WorkflowVersionDto,
} from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

const key = (orgId: string | null) => ['workflows', orgId] as const;

export function useWorkflows(projectId?: string) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: [...key(orgId), projectId ?? 'all'],
    queryFn: () =>
      api.get<WorkflowDto[]>(`/workflows${projectId ? `?projectId=${projectId}` : ''}`),
    enabled: Boolean(orgId),
  });
}

export function useWorkflow(id: string) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['workflow', orgId, id],
    queryFn: () => api.get<WorkflowDto>(`/workflows/${id}`),
    enabled: Boolean(orgId && id),
  });
}

export function useCreateWorkflow() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (input: CreateWorkflowInput) => api.post<WorkflowDto>('/workflows', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(orgId) }),
  });
}

export function useUpdateWorkflow(id: string) {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (input: UpdateWorkflowInput) => api.patch<WorkflowDto>(`/workflows/${id}`, input),
    onSuccess: (data) => {
      qc.setQueryData(['workflow', orgId, id], data);
      void qc.invalidateQueries({ queryKey: key(orgId) });
    },
  });
}

export function useToggleWorkflow(id: string) {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (active: boolean) =>
      api.post<WorkflowDto>(`/workflows/${id}/${active ? 'activate' : 'deactivate'}`),
    onSuccess: (data) => {
      qc.setQueryData(['workflow', orgId, id], data);
      void qc.invalidateQueries({ queryKey: key(orgId) });
    },
  });
}

export function useDeleteWorkflow() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/workflows/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(orgId) }),
  });
}

export function useWorkflowVersions(id: string) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['workflow-versions', orgId, id],
    queryFn: () => api.get<WorkflowVersionDto[]>(`/workflows/${id}/versions`),
    enabled: Boolean(orgId && id),
  });
}

export function useRestoreWorkflowVersion(id: string) {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (version: number) =>
      api.post<WorkflowDto>(`/workflows/${id}/versions/${version}/restore`, {}),
    onSuccess: (data) => {
      qc.setQueryData(['workflow', orgId, id], data);
      void qc.invalidateQueries({ queryKey: ['workflow-versions', orgId, id] });
      void qc.invalidateQueries({ queryKey: ['workflow-graph', orgId, id] });
    },
  });
}

export function usePublishWorkflow(id: string) {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (publish: boolean) =>
      api.post<WorkflowDto>(`/marketplace/${publish ? 'publish' : 'unpublish'}/${id}`, {}),
    onSuccess: (data) => {
      qc.setQueryData(['workflow', orgId, id], data);
      void qc.invalidateQueries({ queryKey: ['marketplace', orgId] });
    },
  });
}
