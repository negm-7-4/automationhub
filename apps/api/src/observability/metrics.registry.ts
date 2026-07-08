import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from 'prom-client';

// ---------------------------------------------------------------------------
// Singleton prom-client registry + app metrics. Module-scoped so both the Nest
// DI world (controller/interceptor) and plain helpers can record without DI.
// ---------------------------------------------------------------------------

export const metricsRegistry = new Registry();
metricsRegistry.setDefaultLabels({ app: 'automationhub-api' });
collectDefaultMetrics({ register: metricsRegistry });

export const executionsTotal = new Counter({
  name: 'automationhub_executions_total',
  help: 'Workflow executions observed, labeled by status and mode',
  labelNames: ['status', 'mode'] as const,
  registers: [metricsRegistry],
});

export const httpRequestDuration = new Histogram({
  name: 'automationhub_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'] as const,
  buckets: [0.005, 0.025, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [metricsRegistry],
});

export const workflowsGauge = new Gauge({
  name: 'automationhub_workflows_total',
  help: 'Workflows in the database, labeled by lifecycle status',
  labelNames: ['status'] as const,
  registers: [metricsRegistry],
});
