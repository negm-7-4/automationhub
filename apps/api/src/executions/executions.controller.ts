import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  executionQuerySchema,
  type ExecutionQuery,
  runWorkflowSchema,
  type RunWorkflowInput,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { ExecutionsService } from './executions.service';

@ApiTags('executions')
@Controller('executions')
@UseGuards(OrgGuard)
export class ExecutionsController {
  constructor(private readonly executions: ExecutionsService) {}

  @Get()
  list(
    @CurrentOrg() org: OrgContext,
    @Query(new ZodValidationPipe(executionQuerySchema)) query: ExecutionQuery,
  ) {
    return this.executions.list(org.organizationId, query);
  }

  @Get(':id')
  get(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.executions.get(org.organizationId, id);
  }

  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry a failed execution' })
  retry(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.executions.retry(org.organizationId, user.id, id);
  }

  @Post('sync/:workflowId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Pull latest executions for a workflow from n8n' })
  async sync(@CurrentOrg() org: OrgContext, @Param('workflowId') workflowId: string) {
    const synced = await this.executions.syncForWorkflow(org.organizationId, workflowId);
    return { synced };
  }

  @Post('run/:workflowId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger a workflow run (via its webhook trigger)' })
  run(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') workflowId: string,
    @Body(new ZodValidationPipe(runWorkflowSchema)) dto: RunWorkflowInput,
  ) {
    return this.executions.run(org.organizationId, user.id, workflowId, dto);
  }
}
