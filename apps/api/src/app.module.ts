import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';

import { ConfigModule } from './config/config.module';
import { AppConfig } from './config/app.config';
import { PrismaModule } from './prisma/prisma.module';
import { CommonModule } from './common/common.module';
import { N8nModule } from './n8n/n8n.module';
import { RealtimeModule } from './realtime/realtime.module';

import { AuthModule } from './auth/auth.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { ProjectsModule } from './projects/projects.module';
import { WorkflowsModule } from './workflows/workflows.module';
import { ExecutionsModule } from './executions/executions.module';
import { SecretsModule } from './secrets/secrets.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { ConnectionsModule } from './connections/connections.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MarketplaceModule } from './marketplace/marketplace.module';
import { BillingModule } from './billing/billing.module';
import { AiModule } from './ai/ai.module';
import { ObservabilityModule } from './observability/observability.module';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        pinoHttp: {
          level: config.isProduction ? 'info' : 'debug',
          transport: config.isProduction
            ? undefined
            : { target: 'pino-pretty', options: { singleLine: true, colorize: true } },
          redact: ['req.headers.authorization', 'req.headers.cookie'],
          autoLogging: { ignore: (req) => req.url?.startsWith('/api/health') ?? false },
        },
      }),
    }),
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 300 }] }),
    BullModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => {
        const url = new URL(config.get('REDIS_URL'));
        return {
          connection: {
            host: url.hostname,
            port: Number(url.port) || 6379,
            username: url.username || undefined,
            password: url.password || undefined,
            db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) || 0 : 0,
            maxRetriesPerRequest: null,
            // Boot even when Redis is briefly unavailable: connect lazily and
            // cap reconnection backoff so a missing Redis never crashes the API.
            enableOfflineQueue: true,
            lazyConnect: true,
            retryStrategy: (times: number) => Math.min(times * 500, 5_000),
          },
        };
      },
    }),
    PrismaModule,
    CommonModule,
    N8nModule,
    RealtimeModule,
    AuthModule,
    OrganizationsModule,
    ProjectsModule,
    WorkflowsModule,
    ExecutionsModule,
    SecretsModule,
    ApiKeysModule,
    ConnectionsModule,
    DashboardModule,
    HealthModule,
    NotificationsModule,
    MarketplaceModule,
    BillingModule,
    AiModule,
    ObservabilityModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
