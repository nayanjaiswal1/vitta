import { NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
export declare const REQUEST_ID_HEADER = "x-request-id";
export declare const CORRELATION_ID_HEADER = "x-correlation-id";
export declare class RequestIdInterceptor implements NestInterceptor {
    private readonly logger;
    intercept(context: ExecutionContext, next: CallHandler): Observable<any>;
}
