import { ErrorInfo } from 'react';

/**
 * Error Reporting Service
 *
 * This service provides a centralized way to report errors to external services
 * like Sentry, LogRocket, or custom error tracking solutions.
 *
 * To enable Sentry:
 * 1. Install: npm install @sentry/react
 * 2. Uncomment the Sentry code below
 * 3. Add VITE_SENTRY_DSN to your .env file
 */

// Uncomment to enable Sentry integration
// import * as Sentry from '@sentry/react';

interface ErrorContext {
  userId?: string;
  userEmail?: string;
  componentStack?: string;
  [key: string]: any;
}

class ErrorReportingService {
  private isInitialized = false;
  private isDevelopment = import.meta.env.DEV;

  /**
   * Initialize the error reporting service
   * Call this once in your app's entry point (e.g., main.tsx)
   */
  init() {
    if (this.isInitialized) {
      return;
    }

    const sentryDsn = import.meta.env.VITE_SENTRY_DSN;

    // Only initialize in production if DSN is provided
    if (!this.isDevelopment && sentryDsn) {
      // Uncomment to enable Sentry
      // Sentry.init({
      //   dsn: sentryDsn,
      //   environment: import.meta.env.MODE,
      //   integrations: [
      //     new Sentry.BrowserTracing(),
      //     new Sentry.Replay({
      //       maskAllText: true,
      //       blockAllMedia: true,
      //     }),
      //   ],
      //   tracesSampleRate: 0.1,
      //   replaysSessionSampleRate: 0.1,
      //   replaysOnErrorSampleRate: 1.0,
      // });

      this.isInitialized = true;
      console.log('[ErrorReporting] Service initialized');
    } else if (this.isDevelopment) {
      console.log(
        '[ErrorReporting] Running in development mode - errors will only be logged to console',
      );
    } else {
      console.warn('[ErrorReporting] VITE_SENTRY_DSN not configured - error reporting disabled');
    }
  }

  /**
   * Log an error with optional context
   */
  logError(error: Error, errorInfo?: ErrorInfo, context?: ErrorContext) {
    // Always log to console in development
    if (this.isDevelopment) {
      console.error('[ErrorReporting] Error:', error);
      if (errorInfo) {
        console.error('[ErrorReporting] Error Info:', errorInfo);
      }
      if (context) {
        console.error('[ErrorReporting] Context:', context);
      }
      return;
    }

    // In production, send to error reporting service
    if (this.isInitialized) {
      // Uncomment to enable Sentry
      // Sentry.withScope((scope) => {
      //   // Add context
      //   if (context) {
      //     Object.entries(context).forEach(([key, value]) => {
      //       scope.setContext(key, value);
      //     });
      //   }

      //   // Add component stack if available
      //   if (errorInfo?.componentStack) {
      //     scope.setContext('react', {
      //       componentStack: errorInfo.componentStack,
      //     });
      //   }

      //   // Capture the exception
      //   Sentry.captureException(error);
      // });

      // Fallback: log to console if Sentry is not configured
      console.error('[ErrorReporting] Error:', error.message, error.stack);
    } else {
      // Fallback: just log to console
      console.error('[ErrorReporting] Error (not reported):', error.message);
    }
  }

  /**
   * Log a message for debugging
   */
  logMessage(
    message: string,
    level: 'info' | 'warning' | 'error' = 'info',
    context?: Record<string, any>,
  ) {
    if (this.isDevelopment) {
      console.log(`[ErrorReporting] ${level.toUpperCase()}: ${message}`, context);
      return;
    }

    if (this.isInitialized) {
      // Uncomment to enable Sentry
      // Sentry.captureMessage(message, {
      //   level: level as any,
      //   contexts: context ? { extra: context } : undefined,
      // });
    }
  }

  /**
   * Set user context for error reports
   */
  setUser(_user: { id?: string; email?: string; username?: string } | null) {
    if (!this.isInitialized) {
      return;
    }

    // Uncomment to enable Sentry
    // if (user) {
    //   Sentry.setUser({
    //     id: user.id,
    //     email: user.email,
    //     username: user.username,
    //   });
    // } else {
    //   Sentry.setUser(null);
    // }
  }

  /**
   * Add breadcrumb for debugging
   */
  addBreadcrumb(message: string, category?: string, data?: Record<string, any>) {
    if (this.isDevelopment) {
      console.log(`[ErrorReporting] Breadcrumb [${category || 'default'}]: ${message}`, data);
      return;
    }

    if (this.isInitialized) {
      // Uncomment to enable Sentry
      // Sentry.addBreadcrumb({
      //   message,
      //   category,
      //   data,
      //   level: 'info',
      //   timestamp: Date.now() / 1000,
      // });
    }
  }
}

// Export singleton instance
export const errorReportingService = new ErrorReportingService();

// Export for initialization in main.tsx
export const initErrorReporting = () => {
  errorReportingService.init();
};
