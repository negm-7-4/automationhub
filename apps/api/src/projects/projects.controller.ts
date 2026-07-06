import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  createFolderSchema,
  type CreateFolderInput,
  createProjectSchema,
  type CreateProjectInput,
  MembershipRole,
  updateFolderSchema,
  type UpdateFolderInput,
  updateProjectSchema,
  type UpdateProjectInput,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@Controller()
@UseGuards(OrgGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('projects')
  list(@CurrentOrg() org: OrgContext) {
    return this.projects.list(org.organizationId);
  }

  @Get('projects/:id')
  get(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.projects.get(org.organizationId, id);
  }

  @Post('projects')
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  create(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createProjectSchema)) dto: CreateProjectInput,
  ) {
    return this.projects.create(org.organizationId, user.id, dto);
  }

  @Patch('projects/:id')
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  update(
    @CurrentOrg() org: OrgContext,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateProjectSchema)) dto: UpdateProjectInput,
  ) {
    return this.projects.update(org.organizationId, id, dto);
  }

  @Delete('projects/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  remove(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.projects.remove(org.organizationId, id);
  }

  // --- folders -------------------------------------------------------------

  @Get('projects/:projectId/folders')
  listFolders(@CurrentOrg() org: OrgContext, @Param('projectId') projectId: string) {
    return this.projects.listFolders(org.organizationId, projectId);
  }

  @Post('folders')
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  createFolder(
    @CurrentOrg() org: OrgContext,
    @Body(new ZodValidationPipe(createFolderSchema)) dto: CreateFolderInput,
  ) {
    return this.projects.createFolder(org.organizationId, dto);
  }

  @Patch('folders/:id')
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  updateFolder(
    @CurrentOrg() org: OrgContext,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFolderSchema)) dto: UpdateFolderInput,
  ) {
    return this.projects.updateFolder(org.organizationId, id, dto);
  }

  @Delete('folders/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  removeFolder(@CurrentOrg() org: OrgContext, @Param('id') id: string) {
    return this.projects.removeFolder(org.organizationId, id);
  }
}
