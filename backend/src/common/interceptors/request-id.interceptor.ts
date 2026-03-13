import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';

export const REQUEST_ID_HEADER = 'x-request-id';
export const CORRELATION_ID_HEADER = 'x-correlation-id';

@Injectable()
export class RequestIdInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestIdInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    let requestId = request.headers[REQUEST_ID_HEADER] as string;
    let correlationId = request.headers[CORRELATION_ID_HEADER] as string;

    if (!requestId) {
      requestId = uuidv4();
    }

    if (!correlationId) {
      correlationId = requestId;
    }

    request.requestId = requestId;
    request.correlationId = correlationId;

    response.setHeader(REQUEST_ID_HEADER, requestId);
    response.setHeader(CORRELATION_ID_HEADER, correlationId);

    const startTime = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          this.logger.log({
            requestId,
            correlationId,
            method: request.method,
            path: request.url,
            statusCode: response.statusCode,
            duration: `${duration}ms`,
          });
        },
        error: (error: Error) => {
          const duration = Date.now() - startTime;
          this.logger.error({
            requestId,
            correlationId,
            method: request.method,
            path: request.url,
            statusCode: response.statusCode,
            duration: `${duration}ms`,
            error: error.message,
            stack: error.stack,
          });
        },
      }),
    );
  }
}
