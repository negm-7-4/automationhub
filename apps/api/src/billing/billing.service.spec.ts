import { ServiceUnavailableException } from '@nestjs/common';
import { PlanTier } from '@automationhub/shared';
import { BillingService } from './billing.service';
import type { AppConfig } from '../config/app.config';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuditService } from '../common/audit/audit.service';
import type { NotificationsService } from '../notifications/notifications.service';

function makeService(env: Record<string, string> = {}) {
  const config = { get: (k: string) => env[k] ?? '' } as unknown as AppConfig;
  const prisma = {
    subscription: {
      findUnique: jest.fn().mockResolvedValue({
        organizationId: 'org1',
        plan: 'FREE',
        status: 'ACTIVE',
        currentPeriodEnd: null,
        stripeCustomerId: null,
      }),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    workflow: { count: jest.fn().mockResolvedValue(3) },
    execution: { count: jest.fn().mockResolvedValue(120) },
    membership: { count: jest.fn().mockResolvedValue(2) },
    secret: { count: jest.fn().mockResolvedValue(4) },
  } as unknown as PrismaService;
  const audit = { record: jest.fn() } as unknown as AuditService;
  const notifications = { create: jest.fn() } as unknown as NotificationsService;
  return new BillingService(config, prisma, audit, notifications);
}

describe('BillingService', () => {
  it('reports usage against plan limits without Stripe configured', async () => {
    const service = makeService();
    const info = await service.info('org1');
    expect(info.plan).toBe(PlanTier.FREE);
    expect(info.stripeEnabled).toBe(false);
    expect(info.usage.workflows).toEqual({ used: 3, limit: 5 });
    expect(info.usage.members).toEqual({ used: 2, limit: 3 });
  });

  it('degrades gracefully: checkout 503s when STRIPE_SECRET_KEY is unset', async () => {
    const service = makeService();
    await expect(service.createCheckout('org1', 'a@b.com', PlanTier.PRO)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('webhook 503s when the webhook secret is unset', async () => {
    const service = makeService({ STRIPE_SECRET_KEY: 'sk_test' });
    await expect(service.handleWebhook(Buffer.from('{}'), 'sig')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
