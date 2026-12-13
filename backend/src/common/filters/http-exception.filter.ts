import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { isOAuthSpecPath } from '@common/constants/oauth-spec-routes';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : { message: 'Internal server error' };

    this.logger.error(
      `${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : 'Unknown error',
    );

    // OAuth/MCP clients parse RFC 6749 §5.2 `{error, error_description}`, not our envelope.
    if (isOAuthSpecPath(request.path)) {
      const detail = typeof message === 'string' ? message : (message as any)?.message;
      const code = typeof message === 'object' ? (message as any)?.oauthError : undefined;
      response.status(status).json({
        error:
          code ||
          (status >= 500
            ? 'server_error'
            : status === HttpStatus.UNAUTHORIZED
              ? 'invalid_client'
              : 'invalid_request'),
        error_description: Array.isArray(detail) ? detail.join(', ') : detail || 'Request failed',
      });
      return;
    }

    const errorResponse = {
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      error: typeof message === 'string' ? { message } : message,
    };

    response.status(status).json(errorResponse);
  }
}
