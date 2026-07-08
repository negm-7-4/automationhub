/* eslint-disable @typescript-eslint/no-require-imports, no-console */
// ---------------------------------------------------------------------------
// OpenTelemetry + Sentry bootstrap. Imported FIRST in main.ts so auto-
// instrumentation can patch http/express/nest before they load. Everything is
// env-guarded and lazy-required: with no OTEL_EXPORTER_OTLP_ENDPOINT /
// SENTRY_DSN the heavy SDKs are never even required — zero cost in dev/tests.
// Deliberately dependency-injection-free: it must run before Nest exists.
// ---------------------------------------------------------------------------

export function startTelemetry(): void {
  if (process.env.NODE_ENV === 'test') return;

  const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT ?? '';
  if (otlpEndpoint) {
    try {
      const { NodeSDK } = require('@opentelemetry/sdk-node');
      const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
      const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');

      const sdk = new NodeSDK({
        serviceName: process.env.OTEL_SERVICE_NAME || 'automationhub-api',
        traceExporter: new OTLPTraceExporter({
          url: `${otlpEndpoint.replace(/\/$/, '')}/v1/traces`,
        }),
        instrumentations: [
          getNodeAutoInstrumentations({
            // fs instrumentation is noisy and rarely useful for an API service.
            '@opentelemetry/instrumentation-fs': { enabled: false },
          }),
        ],
      });
      sdk.start();
      process.on('SIGTERM', () => {
        void sdk.shutdown();
      });
      console.log(`[telemetry] OpenTelemetry tracing -> ${otlpEndpoint}`);
    } catch (err) {
      console.warn(`[telemetry] OTel init failed (continuing without): ${(err as Error).message}`);
    }
  }

  const sentryDsn = process.env.SENTRY_DSN ?? '';
  if (sentryDsn) {
    try {
      const Sentry = require('@sentry/node');
      Sentry.init({
        dsn: sentryDsn,
        environment: process.env.NODE_ENV ?? 'development',
        tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0),
      });
      console.log('[telemetry] Sentry error reporting enabled');
    } catch (err) {
      console.warn(
        `[telemetry] Sentry init failed (continuing without): ${(err as Error).message}`,
      );
    }
  }
}
