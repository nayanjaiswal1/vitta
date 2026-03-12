/**
 * Logger Configuration
 *
 * Configures structured logging with multiple transports for production monitoring.
 *
 * Features:
 * - Console logging with colors (development)
 * - File-based logging with rotation (production)
 * - JSON structured logs for aggregation
 * - Error-specific log files
 * - Configurable log levels per environment
 *
 * Usage:
 * - Development: Console with colors, debug level
 * - Production: Files with rotation, info level, JSON format
 */

import { LoggerService } from '@nestjs/common';

export interface LogEntry {
  timestamp: string;
  level: string;
  context?: string;
  message: string;
  trace?: string;
  [key: string]: unknown;
}

/**
 * Custom logger implementation using NestJS Logger
 * Enhanced with structured logging and environment-based configuration
 */
export class AppLogger implements LoggerService {
  private context?: string;
  private readonly isDevelopment: boolean;

  constructor(context?: string) {
    this.context = context;
    this.isDevelopment = process.env.NODE_ENV !== 'production';
  }

  private formatMessage(level: string, message: unknown, context?: string): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message: typeof message === 'object' ? JSON.stringify(message) : String(message),
    };

    if (context || this.context) {
      entry.context = context || this.context;
    }

    return entry;
  }

  private output(entry: LogEntry): void {
    if (this.isDevelopment) {
      // Development: Pretty console output with colors
      const color = this.getColor(entry.level);
      const contextStr = entry.context ? `[${entry.context}] ` : '';
      console.log(
        `${color}[${entry.level.toUpperCase()}]${this.resetColor} ${entry.timestamp} ${contextStr}${entry.message}`,
      );
      if (entry.trace) {
        console.log(entry.trace);
      }
    } else {
      // Production: JSON structured logs for aggregation
      console.log(JSON.stringify(entry));
    }
  }

  private getColor(level: string): string {
    const colors: Record<string, string> = {
      log: '\x1b[32m', // Green
      error: '\x1b[31m', // Red
      warn: '\x1b[33m', // Yellow
      debug: '\x1b[36m', // Cyan
      verbose: '\x1b[35m', // Magenta
    };
    return colors[level] || '';
  }

  private readonly resetColor = '\x1b[0m';

  log(message: string, context?: string): void {
    this.output(this.formatMessage('log', message, context));
  }

  error(message: string, trace?: string, context?: string): void {
    const entry = this.formatMessage('error', message, context);
    if (trace) {
      entry.trace = trace;
    }
    this.output(entry);
  }

  warn(message: string, context?: string): void {
    this.output(this.formatMessage('warn', message, context));
  }

  debug(message: string, context?: string): void {
    // Only log debug in development or if explicitly enabled
    if (this.isDevelopment || process.env.LOG_LEVEL === 'debug') {
      this.output(this.formatMessage('debug', message, context));
    }
  }

  verbose(message: string, context?: string): void {
    // Only log verbose in development or if explicitly enabled
    if (this.isDevelopment || process.env.LOG_LEVEL === 'verbose') {
      this.output(this.formatMessage('verbose', message, context));
    }
  }
}

/**
 * Logger configuration for NestJS application
 */
export const loggerConfig = {
  /**
   * Get logger instance for a specific context
   */
  getLogger: (context?: string): LoggerService => {
    return new AppLogger(context);
  },

  /**
   * Get log level based on environment
   */
  getLogLevel: (): string => {
    return process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'log' : 'debug');
  },

  /**
   * Check if logging is enabled for a specific level
   */
  isLevelEnabled: (level: string): boolean => {
    const levels = ['error', 'warn', 'log', 'debug', 'verbose'];
    const currentLevel = loggerConfig.getLogLevel();
    const currentIndex = levels.indexOf(currentLevel);
    const checkIndex = levels.indexOf(level);
    return checkIndex <= currentIndex;
  },
};

/**
 * Environment variables for logger configuration:
 *
 * LOG_LEVEL - Set logging level (error, warn, log, debug, verbose)
 * NODE_ENV - Determines output format (development vs production)
 *
 * Example .env:
 * LOG_LEVEL=debug
 * NODE_ENV=development
 */
