import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, CreditCard, ExternalLink } from 'lucide-react';
import { PLAN_LIMITS, PLAN_PRICING, PlanTier } from '@automationhub/shared';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api';
import { useBilling, useBillingPortal, useCheckout } from '@/hooks/use-billing';

const PLAN_ORDER: PlanTier[] = [PlanTier.FREE, PlanTier.PRO, PlanTier.TEAM];

const PLAN_FEATURES: Record<PlanTier, string[]> = {
  FREE: ['5 workflows', '1,000 executions/mo', '3 members', 'Community support'],
  PRO: [
    '50 workflows',
    '50,000 executions/mo',
    '15 members',
    'AI workflow assistant',
    'Priority support',
  ],
  TEAM: ['500 workflows', '1M executions/mo', '100 members', 'SSO-ready', 'Dedicated support'],
};

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {used.toLocaleString()} / {limit.toLocaleString()}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            pct >= 90 ? 'bg-destructive' : pct >= 70 ? 'bg-amber-500' : 'bg-primary',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function BillingPage() {
  const billing = useBilling();
  const checkout = useCheckout();
  const portal = useBillingPortal();
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    const result = params.get('checkout');
    if (result === 'success') {
      toast.success('Subscription updated', { description: 'Welcome to your new plan!' });
      setParams({}, { replace: true });
    } else if (result === 'canceled') {
      toast.info('Checkout canceled');
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const info = billing.data;

  const handleUpgrade = async (plan: PlanTier) => {
    try {
      await checkout.mutateAsync(plan);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Checkout unavailable');
    }
  };

  const handlePortal = async () => {
    try {
      await portal.mutateAsync();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Billing portal unavailable');
    }
  };

  if (billing.isLoading || !info) {
    return (
      <div>
        <PageHeader title="Billing" description="Plan, usage and payment settings." />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Billing"
        description="Plan, usage and payment settings."
        actions={
          info.stripeEnabled && info.plan !== PlanTier.FREE ? (
            <Button variant="outline" onClick={handlePortal} disabled={portal.isPending}>
              {portal.isPending ? <Spinner /> : <ExternalLink className="h-4 w-4" />}
              Manage billing
            </Button>
          ) : undefined
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CreditCard className="h-4 w-4" /> Current plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-semibold">{info.plan}</span>
              <Badge variant={info.status === 'ACTIVE' ? 'secondary' : 'destructive'}>
                {info.status}
              </Badge>
            </div>
            {info.currentPeriodEnd && (
              <p className="text-sm text-muted-foreground">
                Renews {new Date(info.currentPeriodEnd).toLocaleDateString()}
              </p>
            )}
            {!info.stripeEnabled && (
              <p className="text-xs text-muted-foreground">
                Stripe is not configured on this deployment — plans are managed manually.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Usage this month</CardTitle>
            <CardDescription>Live usage measured against your plan limits.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <UsageBar label="Workflows" {...info.usage.workflows} />
            <UsageBar label="Executions" {...info.usage.executionsThisMonth} />
            <UsageBar label="Members" {...info.usage.members} />
            <UsageBar label="Secrets" {...info.usage.secrets} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_ORDER.map((plan) => {
          const isCurrent = info.plan === plan;
          const price = PLAN_PRICING[plan];
          return (
            <Card
              key={plan}
              className={cn('flex flex-col', plan === PlanTier.PRO && 'border-primary shadow-sm')}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{plan}</CardTitle>
                  {plan === PlanTier.PRO && <Badge>Popular</Badge>}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold tabular-nums">${price}</span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <ul className="space-y-2 text-sm">
                  {PLAN_FEATURES[plan].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-primary" /> {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto">
                  {isCurrent ? (
                    <Button className="w-full" variant="outline" disabled>
                      Current plan
                    </Button>
                  ) : plan === PlanTier.FREE ? (
                    <Button
                      className="w-full"
                      variant="outline"
                      onClick={handlePortal}
                      disabled={!info.stripeEnabled}
                    >
                      Downgrade via portal
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      onClick={() => handleUpgrade(plan)}
                      disabled={checkout.isPending || !info.stripeEnabled}
                    >
                      {checkout.isPending ? <Spinner /> : `Upgrade to ${plan}`}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Limits enforced per organization. PLAN_LIMITS:{' '}
        {PLAN_ORDER.map((p) => `${p} ${PLAN_LIMITS[p].workflows} wf`).join(' · ')}
      </p>
    </div>
  );
}
