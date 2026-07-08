import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  createCheckoutSchema,
  type CreateCheckoutInput,
  MembershipRole,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { BillingService } from './billing.service';

@ApiTags('billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  @UseGuards(OrgGuard)
  @ApiOperation({ summary: 'Current plan, status and usage vs limits' })
  info(@CurrentOrg() org: OrgContext) {
    return this.billing.info(org.organizationId);
  }

  @Post('checkout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OrgGuard, RolesGuard)
  @Roles(MembershipRole.OWNER)
  @ApiOperation({ summary: 'Create a Stripe Checkout session for an upgrade' })
  checkout(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCheckoutSchema)) dto: CreateCheckoutInput,
  ) {
    return this.billing.createCheckout(org.organizationId, user.email, dto.plan);
  }

  @Post('portal')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OrgGuard, RolesGuard)
  @Roles(MembershipRole.OWNER)
  @ApiOperation({ summary: 'Create a Stripe Customer Portal session' })
  portal(@CurrentOrg() org: OrgContext) {
    return this.billing.createPortal(org.organizationId);
  }

  @Public()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stripe webhook receiver (signature-verified)' })
  webhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature?: string) {
    if (!signature) throw new BadRequestException('Missing stripe-signature header');
    if (!req.rawBody) throw new BadRequestException('Missing raw body');
    return this.billing.handleWebhook(req.rawBody, signature);
  }
}
