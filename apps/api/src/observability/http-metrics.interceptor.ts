import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { type Observable, tap } from 'rxjs';
import { httpRequestDuration } from './metrics.registry';

/** Times every HTTP request into the Prometheus histogram. */
@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const start = process.hrtime.bigint();
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    // Use the route pattern (not the raw URL) to keep label cardinality bounded.
    const route = (request.route as { path?: string } | undefined)?.path ?? 'unknown';

    return next.handle().pipe(
      tap({
        finalize: () => {
          const seconds = Number(process.hrtime.bigint() - start) / 1e9;
          httpRequestDuration.observe(
            { method: request.method, route, status_code: String(response.statusCode) },
            seconds,
          );
        },
      }),
    );
  }
}
