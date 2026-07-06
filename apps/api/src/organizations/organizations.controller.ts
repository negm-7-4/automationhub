import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  createOrganizationSchema,
  type CreateOrganizationInput,
  inviteMemberSchema,
  type InviteMemberInput,
  MembershipRole,
  updateMemberRoleSchema,
  type UpdateMemberRoleInput,
} from '@automationhub/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { OrganizationsService } from './organizations.service';

@ApiTags('organizations')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createOrganizationSchema)) dto: CreateOrganizationInput,
  ) {
    return this.organizations.create(user.id, dto);
  }

  @Get('current')
  @UseGuards(OrgGuard)
  current(@CurrentOrg() org: OrgContext) {
    return this.organizations.current(org);
  }

  @Get('current/members')
  @UseGuards(OrgGuard)
  members(@CurrentOrg() org: OrgContext) {
    return this.organizations.members(org.organizationId);
  }

  @Post('current/invitations')
  @UseGuards(OrgGuard, RolesGuard)
  @Roles(MembershipRole.ADMIN)
  invite(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(inviteMemberSchema)) dto: InviteMemberInput,
  ) {
    return this.organizations.invite(org, user.id, dto);
  }

  @Patch('current/members/:userId')
  @UseGuards(OrgGuard, RolesGuard)
  @Roles(MembershipRole.OWNER)
  updateRole(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body(new ZodValidationPipe(updateMemberRoleSchema)) dto: UpdateMemberRoleInput,
  ) {
    return this.organizations.updateMemberRole(org, user.id, userId, dto);
  }
}
