import { Injectable, LoggerService } from '@nestjs/common';
import * as winston from 'winston';
import DailyRotateFile = require('winston-daily-rotate-file');
import * as path from 'path';

@Injectable()
export class WinstonLoggerService implements LoggerService {
  private logger: winston.Logger;
  private context?: string;

  constructor(context?: string) {
    this.context = context;
    this.logger = this.createLogger();
  }

  private createLogger(): winston.Logger {
    const isDevelopment = process.env.NODE_ENV !== 'production';
    const logLevel = process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info');

    // Define log format
    const logFormat = winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      winston.format.json(),
    );

    // Console format for development
    const consoleFormat = winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.printf(({ timestamp, level, message, context, trace, ...meta }) => {
        const ctx = context ? `[${context}] ` : '';
        const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
        const traceStr = trace ? `\n${trace}` : '';
        return `${timestamp} ${level}: ${ctx}${message}${metaStr}${traceStr}`;
      }),
    );

    // Create transports
    const transports: winston.transport[] = [];

    // Console transport (always enabled)
    transports.push(
      new winston.transports.Console({
        format: isDevelopment ? consoleFormat : logFormat,
      }),
    );

    // File transports (all environments, so dev errors are readable without the terminal)
    {
      // Combined logs
      transports.push(
        new DailyRotateFile({
          filename: path.join('logs', 'application-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '14d',
          format: logFormat,
        }),
      );

      // Error logs
      transports.push(
        new DailyRotateFile({
          filename: path.join('logs', 'error-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '30d',
          level: 'error',
          format: logFormat,
        }),
      );

      // Warn logs
      transports.push(
        new DailyRotateFile({
          filename: path.join('logs', 'warn-%DATE%.log'),
          datePattern: 'YYYY-MM-DD',
          zippedArchive: true,
          maxSize: '20m',
          maxFiles: '14d',
          level: 'warn',
          format: logFormat,
        }),
      );
    }

    return winston.createLogger({
      level: logLevel,
      format: logFormat,
      transports,
      exitOnError: false,
    });
  }

  log(message: unknown, context?: string): void {
    this.logger.info(String(message), { context: context || this.context });
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.logger.error(String(message), {
      context: context || this.context,
      trace,
    });
  }

  warn(message: unknown, context?: string): void {
    this.logger.warn(String(message), { context: context || this.context });
  }

  debug(message: unknown, context?: string): void {
    this.logger.debug(String(message), { context: context || this.context });
  }

  verbose(message: unknown, context?: string): void {
    this.logger.verbose(String(message), { context: context || this.context });
  }

  /**
   * Create a child logger with a specific context
   */
  setContext(context: string): void {
    this.context = context;
  }

  /**
   * Get the underlying Winston logger instance
   */
  getWinstonLogger(): winston.Logger {
    return this.logger;
  }

  /**
   * Log with custom metadata
   */
  logWithMeta(level: string, message: string, meta: Record<string, unknown>): void {
    this.logger.log(level, message, { ...meta, context: this.context });
  }

  /**
   * Log HTTP request
   */
  logHttpRequest(method: string, url: string, statusCode: number, duration: number): void {
    this.logger.info('HTTP Request', {
      context: 'HTTP',
      method,
      url,
      statusCode,
      duration: `${duration}ms`,
    });
  }

  /**
   * Log database query
   */
  logDatabaseQuery(query: string, duration: number, error?: Error): void {
    if (error) {
      this.logger.error('Database Query Failed', {
        context: 'Database',
        query,
        duration: `${duration}ms`,
        error: error.message,
      });
    } else {
      this.logger.debug('Database Query', {
        context: 'Database',
        query,
        duration: `${duration}ms`,
      });
    }
  }
}

/**
 * Factory function to create a logger instance
 */
export function createLogger(context?: string): WinstonLoggerService {
  return new WinstonLoggerService(context);
}
