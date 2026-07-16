import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  explainWorkflowSchema,
  type ExplainWorkflowInput,
  generateWorkflowSchema,
  type GenerateWorkflowInput,
} from '@automationhub/shared';
import { CurrentOrg } from '../common/decorators/current-org.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OrgGuard } from '../common/guards/org.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser, OrgContext } from '../common/types/request-context';
import { AiService } from './ai.service';
import { KnowledgeService } from './knowledge.service';

@ApiTags('ai')
@Controller('ai')
@UseGuards(OrgGuard)
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly knowledgeService: KnowledgeService,
  ) {}

  @Post('generate-workflow')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate a workflow graph from a natural-language prompt' })
  generate(
    @CurrentOrg() org: OrgContext,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(generateWorkflowSchema)) dto: GenerateWorkflowInput,
  ) {
    return this.ai.generateWorkflow(org.organizationId, user.id, dto.prompt);
  }

  @Post('explain-workflow')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Explain a workflow graph in plain language' })
  explain(
    @CurrentOrg() org: OrgContext,
    @Body(new ZodValidationPipe(explainWorkflowSchema)) dto: ExplainWorkflowInput,
  ) {
    return this.ai.explainWorkflow(org.organizationId, dto.graph);
  }

  @Get('usage')
  @ApiOperation({ summary: 'Recent AI usage for the organization' })
  usage(@CurrentOrg() org: OrgContext) {
    return this.ai.usage(org.organizationId);
  }

  @Get('knowledge')
  @ApiOperation({ summary: 'Search the workspace knowledge base (RAG index)' })
  knowledge(@CurrentOrg() org: OrgContext, @Query('q') q?: string) {
    return this.knowledgeService.retrieve(org.organizationId, q ?? '', 8);
  }
}
