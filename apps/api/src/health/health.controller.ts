import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { N8nClient } from '../n8n/n8n.client';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly n8n: N8nClient,
  ) {}

  @Public()
  @Get()
  live(): { status: string; uptime: number } {
    return { status: 'ok', uptime: Math.round(process.uptime()) };
  }

  @Public()
  @Get('ready')
  async ready(): Promise<{ status: string; database: string; n8n: string }> {
    const database = await this.checkDatabase();
    const n8n = this.n8n.isConfigured() ? ((await this.n8n.ping()) ? 'up' : 'down') : 'disabled';
    if (database !== 'up') {
      throw new ServiceUnavailableException({ status: 'error', database, n8n });
    }
    return { status: 'ok', database, n8n };
  }

  private async checkDatabase(): Promise<string> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'up';
    } catch {
      return 'down';
    }
  }
}
