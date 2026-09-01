import { LoggerService } from '@nestjs/common';
import * as winston from 'winston';
export declare class WinstonLoggerService implements LoggerService {
    private logger;
    private context?;
    constructor(context?: string);
    private createLogger;
    log(message: unknown, context?: string): void;
    error(message: unknown, trace?: string, context?: string): void;
    warn(message: unknown, context?: string): void;
    debug(message: unknown, context?: string): void;
    verbose(message: unknown, context?: string): void;
    setContext(context: string): void;
    getWinstonLogger(): winston.Logger;
    logWithMeta(level: string, message: string, meta: Record<string, unknown>): void;
    logHttpRequest(method: string, url: string, statusCode: number, duration: number): void;
    logDatabaseQuery(query: string, duration: number, error?: Error): void;
}
export declare function createLogger(context?: string): WinstonLoggerService;
