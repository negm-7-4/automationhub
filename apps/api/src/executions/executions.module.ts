import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ExecutionsController } from './executions.controller';
import { WebhooksController } from './webhooks.controller';
import { ExecutionsService } from './executions.service';
import { ExecutionMonitorProcessor } from './execution-monitor.processor';
import { EXECUTION_MONITOR_QUEUE } from './executions.constants';

@Module({
  imports: [BullModule.registerQueue({ name: EXECUTION_MONITOR_QUEUE })],
  controllers: [ExecutionsController, WebhooksController],
  providers: [ExecutionsService, ExecutionMonitorProcessor],
  exports: [ExecutionsService],
})
export class ExecutionsModule {}
