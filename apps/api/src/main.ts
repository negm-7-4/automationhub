// Telemetry must initialize before Nest/express are loaded so OTel can patch them.
import { startTelemetry } from './observability/telemetry';

startTelemetry();

import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { API_PREFIX } from '@automationhub/shared';
import { AppModule } from './app.module';
import { AppConfig } from './config/app.config';
import { TenantContextService } from './prisma/tenant-context.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    // Keep the raw request body available for Stripe webhook signature checks.
    rawBody: true,
  });

  const config = app.get(AppConfig);
  const logger = app.get(Logger);
  const tenant = app.get(TenantContextService);
  app.useLogger(logger);

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cookieParser(config.get('COOKIE_SECRET')));

  // Establish the per-request AsyncLocalStorage store + correlation id. Wraps
  // the whole request so guards can enrich it with org/user context.
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = (req.headers['x-request-id'] as string) ?? randomUUID();
    res.setHeader('x-request-id', requestId);
    tenant.run({ requestId }, () => next());
  });

  app.enableCors({
    origin: [config.get('WEB_URL')],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Organization-Id', 'X-Request-Id'],
  });

  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();

  if (!config.isProduction) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('AutomationHub AI API')
      .setDescription('Workflow automation platform powered by n8n — REST + realtime API')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document, {
      customSiteTitle: 'AutomationHub API Docs',
      swaggerOptions: { persistAuthorization: true },
    });
  }

  await app.listen(config.get('PORT'));
  logger.log(
    `AutomationHub API listening on ${config.get('API_URL')} (env: ${config.get('NODE_ENV')})`,
  );
}

void bootstrap();
