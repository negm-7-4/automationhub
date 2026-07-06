import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, Workflow, Zap } from 'lucide-react';
import { formatDuration, formatNumber } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useExecutionSocket } from '@/hooks/use-execution-socket';
import { useDashboardActivity, useDashboardStats, useDashboardTrend } from '@/hooks/use-dashboard';

export function DashboardPage() {
  const stats = useDashboardStats();
  const trend = useDashboardTrend();
  const activity = useDashboardActivity();
  useExecutionSocket();

  const s = stats.data;

  return (
    <div>
      <PageHeader title="Dashboard" description="Your automation activity at a glance." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          index={0}
          label="Workflows"
          value={formatNumber(s?.workflowCount ?? 0)}
          hint={`${s?.activeWorkflowCount ?? 0} active`}
          icon={Workflow}
          loading={stats.isLoading}
        />
        <StatCard
          index={1}
          label="Executions"
          value={formatNumber(s?.executionCount ?? 0)}
          hint={`${s?.executionsToday ?? 0} today`}
          icon={Zap}
          loading={stats.isLoading}
        />
        <StatCard
          index={2}
          label="Success rate"
          value={`${s?.successRate ?? 0}%`}
          hint={`${s?.failureRate ?? 0}% failed`}
          icon={CheckCircle2}
          loading={stats.isLoading}
        />
        <StatCard
          index={3}
          label="Avg duration"
          value={formatDuration(s?.avgDurationMs ?? 0)}
          icon={Clock}
          loading={stats.isLoading}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Executions (last 14 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {trend.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={256}>
                <AreaChart data={trend.data ?? []} margin={{ left: -20, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="ok" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="bad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d: string) => d.slice(5)}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    tickLine={false}
                    axisLine={false}
                    width={32}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="success"
                    stroke="hsl(var(--success))"
                    fill="url(#ok)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="failed"
                    stroke="hsl(var(--destructive))"
                    fill="url(#bad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {activity.isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
            ) : activity.data && activity.data.length > 0 ? (
              activity.data.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0 text-sm">
                    <p className="truncate">
                      <span className="font-medium">{item.actorName}</span>{' '}
                      <span className="text-muted-foreground">
                        {item.action.toLowerCase().replace(/_/g, ' ')}
                      </span>{' '}
                      {item.targetName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">No activity yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
