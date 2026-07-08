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
  marketplaceQuerySchema,
  type MarketplaceQuery,
  MembershipRole,
  useTemplateSchema,
  type UseTemplateInput,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { MarketplaceService } from './marketplace.service';
import { WorkflowsService } from '../workflows/workflows.service';

@ApiTags('marketplace')
@Controller('marketplace')
@UseGuards(OrgGuard)
export class MarketplaceController {
  constructor(
    private readonly marketplace: MarketplaceService,
    private readonly workflows: WorkflowsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Curated + team templates gallery' })
  list(
    @CurrentOrg() org: OrgContext,
    @Query(new ZodValidationPipe(marketplaceQuerySchema)) query: MarketplaceQuery,
  ) {
    return this.marketplace.list(org.organizationId, query);
  }

  @Post(':id/use')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Instantiate a template into a project' })
  use(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(useTemplateSchema)) dto: UseTemplateInput,
  ) {
    return this.marketplace.use(org.organizationId, user.id, id, dto);
  }

  @Post('publish/:workflowId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  @ApiOperation({ summary: 'Publish a workflow as a team template' })
  publish(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') workflowId: string,
  ) {
    return this.workflows.setPublished(org.organizationId, user.id, workflowId, true);
  }

  @Post('unpublish/:workflowId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  unpublish(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('workflowId') workflowId: string,
  ) {
    return this.workflows.setPublished(org.organizationId, user.id, workflowId, false);
  }
}
