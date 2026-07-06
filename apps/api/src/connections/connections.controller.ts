import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  CONNECTORS,
  createConnectionSchema,
  type CreateConnectionInput,
  MembershipRole,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { ConnectionsService } from './connections.service';

@ApiTags('connections')
@Controller()
@UseGuards(OrgGuard)
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  /** Static catalog of supported connectors (public within the app). */
  @Get('connectors')
  catalog() {
    return CONNECTORS;
  }

  @Get('connections')
  list(@CurrentOrg() org: OrgContext) {
    return this.connections.list(org.organizationId);
  }

  @Post('connections')
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  create(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createConnectionSchema)) dto: CreateConnectionInput,
  ) {
    return this.connections.create(org.organizationId, user.id, dto);
  }

  @Delete('connections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RolesGuard)
  @Roles(MembershipRole.ADMIN)
  remove(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.connections.remove(org.organizationId, user.id, id);
  }
}
