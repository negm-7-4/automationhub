import { Logger } from '@nestjs/common';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { type Job, Queue } from 'bullmq';
import { ExecutionsService } from './executions.service';
import {
  EXECUTION_MONITOR_QUEUE,
  MAX_POLLS,
  type MonitorJobData,
  POLL_DELAY_MS,
} from './executions.constants';

/**
 * Polls n8n for the final status of a monitored execution. Re-enqueues itself
 * with a delay until the execution reaches a terminal state or MAX_POLLS.
 */
@Processor(EXECUTION_MONITOR_QUEUE)
export class ExecutionMonitorProcessor extends WorkerHost {
  private readonly logger = new Logger(ExecutionMonitorProcessor.name);

  constructor(
    private readonly executions: ExecutionsService,
    @InjectQueue(EXECUTION_MONITOR_QUEUE) private readonly queue: Queue<MonitorJobData>,
  ) {
    super();
  }

  async process(job: Job<MonitorJobData>): Promise<void> {
    try {
      const terminal = await this.executions.reconcile(job.data);
      if (!terminal && job.data.polls < MAX_POLLS) {
        await this.queue.add(
          'poll',
          { ...job.data, polls: job.data.polls + 1 },
          { delay: POLL_DELAY_MS, removeOnComplete: true, removeOnFail: true },
        );
      }
    } catch (err) {
      this.logger.warn(
        `Monitor poll failed for ${job.data.executionId}: ${(err as Error).message}`,
      );
    }
  }
}
