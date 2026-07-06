import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { ExecutionsService } from './executions.service';

/**
 * Public inbound webhook endpoint. External systems hit this with the webhook
 * token; we record an execution and forward the payload to the n8n trigger.
 */
@ApiTags('webhooks')
@Controller('webhooks/n8n')
export class WebhooksController {
  constructor(private readonly executions: ExecutionsService) {}

  @Public()
  @Post(':token')
  @ApiOperation({ summary: 'Receive an inbound webhook and trigger the workflow' })
  receive(@Param('token') token: string, @Body() payload: unknown) {
    return this.executions.recordFromWebhook(token, payload ?? {});
  }

  @Public()
  @Get(':token')
  receiveGet(@Param('token') token: string, @Query() query: Record<string, unknown>) {
    return this.executions.recordFromWebhook(token, query ?? {});
  }
}
