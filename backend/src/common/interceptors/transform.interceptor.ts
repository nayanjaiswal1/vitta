import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  StreamableFile,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { isOAuthSpecPath } from '@common/constants/oauth-spec-routes';

export interface Response<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  Response<T> | T | StreamableFile
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T> | T | StreamableFile> {
    const request = context.switchToHttp().getRequest();
    if (isOAuthSpecPath(request.path)) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data) =>
        data instanceof StreamableFile
          ? data
          : {
              success: true,
              data: data?.data !== undefined ? data.data : data,
              message: data?.message || 'Operation successful',
              timestamp: new Date().toISOString(),
            },
      ),
    );
  }
}
