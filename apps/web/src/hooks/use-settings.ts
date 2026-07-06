import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ApiKeyDto,
  ConnectionDto,
  ConnectorDefinition,
  CreateApiKeyInput,
  CreateConnectionInput,
  CreateProjectInput,
  CreateSecretInput,
  MembershipDto,
  OrganizationDto,
  ProjectDto,
  SecretDto,
} from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

function useOrgKey() {
  return useAuthStore((s) => s.activeOrgId);
}

export function useSecrets() {
  const orgId = useOrgKey();
  return useQuery({
    queryKey: ['secrets', orgId],
    queryFn: () => api.get<SecretDto[]>('/secrets'),
    enabled: Boolean(orgId),
  });
}

export function useCreateSecret() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (input: CreateSecretInput) => api.post<SecretDto>('/secrets', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['secrets', orgId] }),
  });
}

export function useDeleteSecret() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/secrets/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['secrets', orgId] }),
  });
}

export function useApiKeys() {
  const orgId = useOrgKey();
  return useQuery({
    queryKey: ['api-keys', orgId],
    queryFn: () => api.get<ApiKeyDto[]>('/api-keys'),
    enabled: Boolean(orgId),
  });
}

export function useCreateApiKey() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (input: CreateApiKeyInput) => api.post<ApiKeyDto>('/api-keys', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['api-keys', orgId] }),
  });
}

export function useRevokeApiKey() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/api-keys/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['api-keys', orgId] }),
  });
}

export function useConnectors() {
  return useQuery({
    queryKey: ['connectors'],
    queryFn: () => api.get<ConnectorDefinition[]>('/connectors'),
    staleTime: Infinity,
  });
}

export function useConnections() {
  const orgId = useOrgKey();
  return useQuery({
    queryKey: ['connections', orgId],
    queryFn: () => api.get<ConnectionDto[]>('/connections'),
    enabled: Boolean(orgId),
  });
}

export function useCreateConnection() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (input: CreateConnectionInput) => api.post<ConnectionDto>('/connections', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections', orgId] }),
  });
}

export function useDeleteConnection() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/connections/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['connections', orgId] }),
  });
}

export function useMembers() {
  const orgId = useOrgKey();
  return useQuery({
    queryKey: ['members', orgId],
    queryFn: () => api.get<MembershipDto[]>('/organizations/current/members'),
    enabled: Boolean(orgId),
  });
}

export function useProjects() {
  const orgId = useOrgKey();
  return useQuery({
    queryKey: ['projects', orgId],
    queryFn: () => api.get<ProjectDto[]>('/projects'),
    enabled: Boolean(orgId),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  const orgId = useOrgKey();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => api.post<ProjectDto>('/projects', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects', orgId] }),
  });
}

export function useOrganization() {
  const orgId = useOrgKey();
  return useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => api.get<OrganizationDto>('/organizations/current'),
    enabled: Boolean(orgId),
  });
}
