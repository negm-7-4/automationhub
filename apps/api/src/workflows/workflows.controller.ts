import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createWorkflowSchema,
  type CreateWorkflowInput,
  importWorkflowSchema,
  type ImportWorkflowInput,
  MembershipRole,
  restoreWorkflowVersionSchema,
  type RestoreWorkflowVersionInput,
  updateWorkflowSchema,
  type UpdateWorkflowInput,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { WorkflowsService } from './workflows.service';

@ApiTags('workflows')
@Controller('workflows')
@UseGuards(OrgGuard)
export class WorkflowsController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get()
  list(@CurrentOrg() org: OrgContext, @Query('projectId') projectId?: string) {
    return this.workflows.list(org.organizationId, projectId);
  }

  @Get(':id')
  get(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.workflows.get(org.organizationId, id);
  }

  @Get(':id/graph')
  graph(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.workflows.getGraph(org.organizationId, id);
  }

  @Get(':id/export')
  @ApiOperation({ summary: 'Export the workflow graph as JSON' })
  async export(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    const [workflow, graph] = await Promise.all([
      this.workflows.get(org.organizationId, id),
      this.workflows.getGraph(org.organizationId, id),
    ]);
    return { name: workflow.name, graph };
  }

  @Post()
  @ApiOperation({ summary: 'Create a workflow and sync it to n8n' })
  create(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createWorkflowSchema)) dto: CreateWorkflowInput,
  ) {
    return this.workflows.create(org.organizationId, user.id, dto);
  }

  @Post('import')
  import(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(importWorkflowSchema)) dto: ImportWorkflowInput,
  ) {
    return this.workflows.import(org.organizationId, user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateWorkflowSchema)) dto: UpdateWorkflowInput,
  ) {
    return this.workflows.update(org.organizationId, user.id, id, dto);
  }

  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate the workflow in n8n' })
  activate(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.workflows.activate(org.organizationId, user.id, id);
  }

  @Post(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  deactivate(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.workflows.deactivate(org.organizationId, user.id, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  remove(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.workflows.remove(org.organizationId, user.id, id);
  }

  // --- versions --------------------------------------------------------------

  @Get(':id/versions')
  @ApiOperation({ summary: 'List version snapshots (newest first)' })
  listVersions(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.workflows.listVersions(org.organizationId, id);
  }

  @Get(':id/versions/:version')
  @ApiOperation({ summary: 'Get the graph snapshot of a version' })
  getVersion(
    @CurrentOrg() org: OrgContext,
    @Param('id') id: string,
    @Param('version', ParseIntPipe) version: number,
  ) {
    return this.workflows.getVersionGraph(org.organizationId, id, version);
  }

  @Post(':id/versions/:version/restore')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  @ApiOperation({ summary: 'Restore a snapshot as a new version' })
  restoreVersion(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('version', ParseIntPipe) version: number,
    @Body(new ZodValidationPipe(restoreWorkflowVersionSchema)) dto: RestoreWorkflowVersionInput,
  ) {
    return this.workflows.restoreVersion(
      org.organizationId,
      user.id,
      id,
      version,
      dto.expectedVersion,
    );
  }
}
