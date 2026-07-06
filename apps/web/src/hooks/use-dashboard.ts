import { useQuery } from '@tanstack/react-query';
import type { ActivityDto, DashboardStatsDto, ExecutionTrendPointDto } from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function useDashboardStats() {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['dashboard', 'stats', orgId],
    queryFn: () => api.get<DashboardStatsDto>('/dashboard/stats'),
    enabled: Boolean(orgId),
  });
}

export function useDashboardTrend() {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['dashboard', 'trend', orgId],
    queryFn: () => api.get<ExecutionTrendPointDto[]>('/dashboard/trend'),
    enabled: Boolean(orgId),
  });
}

export function useDashboardActivity() {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['dashboard', 'activity', orgId],
    queryFn: () => api.get<ActivityDto[]>('/dashboard/activity'),
    enabled: Boolean(orgId),
  });
}
