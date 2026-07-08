import { useMutation, useQuery } from '@tanstack/react-query';
import type { BillingInfoDto, CheckoutSessionDto, PlanTier } from '@automationhub/shared';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function useBilling() {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: ['billing', orgId],
    queryFn: () => api.get<BillingInfoDto>('/billing'),
    enabled: Boolean(orgId),
  });
}

export function useCheckout() {
  return useMutation({
    mutationFn: (plan: PlanTier) => api.post<CheckoutSessionDto>('/billing/checkout', { plan }),
    onSuccess: (session) => {
      window.location.assign(session.url);
    },
  });
}

export function useBillingPortal() {
  return useMutation({
    mutationFn: () => api.post<CheckoutSessionDto>('/billing/portal'),
    onSuccess: (session) => {
      window.location.assign(session.url);
    },
  });
}
