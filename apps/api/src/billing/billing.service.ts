import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import Stripe from 'stripe';
import {
  AuditAction,
  type BillingInfoDto,
  type CheckoutSessionDto,
  NotificationLevel,
  NotificationType,
  PLAN_LIMITS,
  PlanTier,
  SubscriptionStatus,
} from '@automationhub/shared';
import { AppConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { notDeleted } from '../common/utils/query.util';

const STRIPE_STATUS_MAP: Record<string, SubscriptionStatus> = {
  active: SubscriptionStatus.ACTIVE,
  trialing: SubscriptionStatus.TRIALING,
  past_due: SubscriptionStatus.PAST_DUE,
  canceled: SubscriptionStatus.CANCELED,
  unpaid: SubscriptionStatus.PAST_DUE,
  incomplete: SubscriptionStatus.INCOMPLETE,
  incomplete_expired: SubscriptionStatus.INCOMPLETE,
};

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripeClient: Stripe | null = null;

  constructor(
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Lazily constructed so the app boots cleanly without a Stripe key. */
  private get stripe(): Stripe {
    const key = this.config.get('STRIPE_SECRET_KEY');
    if (!key) throw new ServiceUnavailableException('Billing is not configured');
    if (!this.stripeClient) {
      this.stripeClient = new Stripe(key, { apiVersion: '2025-02-24.acacia' });
    }
    return this.stripeClient;
  }

  private priceFor(plan: PlanTier): string {
    const price =
      plan === PlanTier.PRO
        ? this.config.get('STRIPE_PRICE_PRO')
        : this.config.get('STRIPE_PRICE_TEAM');
    if (!price) throw new ServiceUnavailableException(`No Stripe price configured for ${plan}`);
    return price;
  }

  async info(organizationId: string): Promise<BillingInfoDto> {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [subscription, workflows, executions, members, secrets] = await Promise.all([
      this.prisma.subscription.findUnique({ where: { organizationId } }),
      this.prisma.workflow.count({ where: { organizationId, ...notDeleted } }),
      this.prisma.execution.count({ where: { organizationId, startedAt: { gte: monthStart } } }),
      this.prisma.membership.count({ where: { organizationId } }),
      this.prisma.secret.count({ where: { organizationId } }),
    ]);

    const plan = (subscription?.plan ?? PlanTier.FREE) as PlanTier;
    const limits = PLAN_LIMITS[plan];
    return {
      plan,
      status: (subscription?.status ?? SubscriptionStatus.ACTIVE) as SubscriptionStatus,
      currentPeriodEnd: subscription?.currentPeriodEnd?.toISOString() ?? null,
      stripeEnabled: Boolean(this.config.get('STRIPE_SECRET_KEY')),
      usage: {
        workflows: { used: workflows, limit: limits.workflows },
        executionsThisMonth: { used: executions, limit: limits.executionsPerMonth },
        members: { used: members, limit: limits.members },
        secrets: { used: secrets, limit: limits.secrets },
      },
    };
  }

  async createCheckout(
    organizationId: string,
    userEmail: string,
    plan: PlanTier,
  ): Promise<CheckoutSessionDto> {
    const subscription = await this.prisma.subscription.findUnique({ where: { organizationId } });
    if (!subscription) throw new NotFoundException('Subscription record missing');

    const webUrl = this.config.get('WEB_URL');
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      client_reference_id: organizationId,
      customer: subscription.stripeCustomerId ?? undefined,
      customer_email: subscription.stripeCustomerId ? undefined : userEmail,
      line_items: [{ price: this.priceFor(plan), quantity: 1 }],
      metadata: { organizationId, plan },
      subscription_data: { metadata: { organizationId, plan } },
      success_url: `${webUrl}/billing?checkout=success`,
      cancel_url: `${webUrl}/billing?checkout=canceled`,
    });
    if (!session.url) throw new ServiceUnavailableException('Stripe did not return a checkout URL');
    return { url: session.url };
  }

  async createPortal(organizationId: string): Promise<CheckoutSessionDto> {
    const subscription = await this.prisma.subscription.findUnique({ where: { organizationId } });
    if (!subscription?.stripeCustomerId) {
      throw new BadRequestException('No billing account yet — upgrade first');
    }
    const session = await this.stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${this.config.get('WEB_URL')}/billing`,
    });
    return { url: session.url };
  }

  /** Verify signature and apply the event. Returns 2xx only when handled. */
  async handleWebhook(rawBody: Buffer, signature: string): Promise<{ received: boolean }> {
    const secret = this.config.get('STRIPE_WEBHOOK_SECRET');
    if (!secret) throw new ServiceUnavailableException('Webhook secret not configured');

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    } catch (err) {
      throw new BadRequestException(`Invalid Stripe signature: ${(err as Error).message}`);
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        await this.applyCheckout(session);
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        await this.applySubscription(sub, event.type === 'customer.subscription.deleted');
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await this.applyPaymentFailure(invoice);
        break;
      }
      default:
        this.logger.debug(`Ignoring Stripe event ${event.type}`);
    }
    return { received: true };
  }

  // --- webhook appliers ------------------------------------------------------

  private async applyCheckout(session: Stripe.Checkout.Session): Promise<void> {
    const organizationId = session.client_reference_id ?? session.metadata?.organizationId;
    const plan = (session.metadata?.plan as PlanTier | undefined) ?? PlanTier.PRO;
    if (!organizationId) {
      this.logger.warn('checkout.session.completed without organizationId');
      return;
    }
    await this.prisma.subscription.update({
      where: { organizationId },
      data: {
        plan,
        status: SubscriptionStatus.ACTIVE,
        stripeCustomerId: typeof session.customer === 'string' ? session.customer : null,
        stripeSubscriptionId:
          typeof session.subscription === 'string' ? session.subscription : null,
      },
    });
    await this.recordChange(
      organizationId,
      plan,
      'Subscription upgraded',
      NotificationLevel.SUCCESS,
    );
  }

  private async applySubscription(sub: Stripe.Subscription, deleted: boolean): Promise<void> {
    const existing = await this.prisma.subscription.findFirst({
      where: {
        OR: [
          { stripeSubscriptionId: sub.id },
          ...(typeof sub.customer === 'string' ? [{ stripeCustomerId: sub.customer }] : []),
        ],
      },
    });
    if (!existing) {
      this.logger.warn(`No local subscription for Stripe sub ${sub.id}`);
      return;
    }

    const plan = deleted
      ? PlanTier.FREE
      : ((sub.metadata?.plan as PlanTier | undefined) ?? (existing.plan as PlanTier));
    const status = deleted
      ? SubscriptionStatus.CANCELED
      : (STRIPE_STATUS_MAP[sub.status] ?? SubscriptionStatus.ACTIVE);
    const periodEnd = sub.current_period_end;

    await this.prisma.subscription.update({
      where: { id: existing.id },
      data: {
        plan,
        status,
        currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
        ...(deleted ? { stripeSubscriptionId: null } : {}),
      },
    });
    await this.recordChange(
      existing.organizationId,
      plan,
      deleted ? 'Subscription canceled — back on the Free plan' : `Subscription is now ${status}`,
      deleted ? NotificationLevel.WARNING : NotificationLevel.INFO,
    );
  }

  private async applyPaymentFailure(invoice: Stripe.Invoice): Promise<void> {
    const customerId = typeof invoice.customer === 'string' ? invoice.customer : null;
    if (!customerId) return;
    const existing = await this.prisma.subscription.findFirst({
      where: { stripeCustomerId: customerId },
    });
    if (!existing) return;
    await this.prisma.subscription.update({
      where: { id: existing.id },
      data: { status: SubscriptionStatus.PAST_DUE },
    });
    await this.notifications.create({
      organizationId: existing.organizationId,
      type: NotificationType.SUBSCRIPTION_CHANGED,
      title: 'Payment failed',
      message: 'Your last payment failed. Update your payment method to keep your plan.',
      level: NotificationLevel.ERROR,
    });
  }

  private async recordChange(
    organizationId: string,
    plan: PlanTier,
    message: string,
    level: NotificationLevel,
  ): Promise<void> {
    await this.audit.record({
      action: AuditAction.SUBSCRIPTION_CHANGED,
      targetType: 'Subscription',
      targetName: plan,
      organizationId,
    });
    await this.notifications.create({
      organizationId,
      type: NotificationType.SUBSCRIPTION_CHANGED,
      title: 'Billing update',
      message,
      level,
    });
  }
}
