import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  MarketplaceItemDto,
  Paginated,
  UseTemplateInput,
  WorkflowDto,
} from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export interface MarketplaceFilters {
  search?: string;
  category?: string;
  source?: 'curated' | 'community';
}

export function useMarketplace(filters: MarketplaceFilters = {}) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  const params = new URLSearchParams({ page: '1', pageSize: '60' });
  if (filters.search) params.set('search', filters.search);
  if (filters.category) params.set('category', filters.category);
  if (filters.source) params.set('source', filters.source);

  return useQuery({
    queryKey: [
      'marketplace',
      orgId,
      filters.search ?? '',
      filters.category ?? '',
      filters.source ?? '',
    ],
    queryFn: () => api.get<Paginated<MarketplaceItemDto>>(`/marketplace?${params.toString()}`),
    enabled: Boolean(orgId),
  });
}

export function useUseTemplate() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: ({ itemId, input }: { itemId: string; input: UseTemplateInput }) =>
      api.post<WorkflowDto>(`/marketplace/${itemId}/use`, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['workflows', orgId] });
    },
  });
}
