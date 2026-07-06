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
  createSecretSchema,
  type CreateSecretInput,
  MembershipRole,
  updateSecretSchema,
  type UpdateSecretInput,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { SecretsService } from './secrets.service';

@ApiTags('secrets')
@Controller('secrets')
@UseGuards(OrgGuard, RolesGuard)
@Roles(MembershipRole.ADMIN)
export class SecretsController {
  constructor(private readonly secrets: SecretsService) {}

  @Get()
  list(@CurrentOrg() org: OrgContext) {
    return this.secrets.list(org.organizationId);
  }

  @Post()
  create(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createSecretSchema)) dto: CreateSecretInput,
  ) {
    return this.secrets.create(org.organizationId, user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentOrg() org: OrgContext,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSecretSchema)) dto: UpdateSecretInput,
  ) {
    return this.secrets.update(org.organizationId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.secrets.remove(org.organizationId, user.id, id);
  }
}
