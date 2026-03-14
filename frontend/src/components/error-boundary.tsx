import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  level?: 'app' | 'page';
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * Global Error Boundary Component
 * Catches JavaScript errors anywhere in the child component tree
 * and displays a fallback UI instead of crashing the entire app
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error to console for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Store error info for potential reporting
    this.setState({
      errorInfo,
    });

    // Here you could integrate with error reporting services like:
    // - Sentry: Sentry.captureException(error, { extra: errorInfo })
    // - LogRocket: LogRocket.captureException(error)
    // - Custom error endpoint
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      // Different UI for app-level vs page-level errors
      if (this.state.level === 'page') {
        return (
          <div className="flex items-center justify-center min-h-[400px] p-6">
            <div className="text-center max-w-md">
              <div className="text-destructive text-5xl mb-4">⚠️</div>
              <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
              <p className="text-muted-foreground mb-4">
                This page encountered an error and couldn't load properly.
              </p>
              {this.state.error && (
                <p className="text-sm text-muted-foreground mb-4 font-mono bg-muted p-2 rounded">
                  {this.state.error.message}
                </p>
              )}
              <div className="flex gap-3 justify-center">
                <Button onClick={this.handleReset} variant="default">
                  Try Again
                </Button>
                <Button onClick={this.handleReload} variant="outline">
                  Reload Page
                </Button>
              </div>
            </div>
          </div>
        );
      }

      // App-level error boundary - more prominent error
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="text-center max-w-lg">
            <div className="text-destructive text-6xl mb-6">🚫</div>
            <h1 className="text-2xl font-bold mb-3">Application Error</h1>
            <p className="text-muted-foreground mb-4">
              We're sorry, but something went wrong with the application. Please try reloading the
              page.
            </p>
            {this.state.error && (
              <div className="mb-6">
                <p className="text-sm font-medium mb-1">Error:</p>
                <pre className="text-xs text-muted-foreground bg-muted p-3 rounded overflow-auto max-h-32 text-left">
                  {this.state.error.message}
                  {this.state.errorInfo?.componentStack && (
                    <>
                      {'\n\nStack Trace:\n'}
                      {this.state.errorInfo.componentStack}
                    </>
                  )}
                </pre>
              </div>
            )}
            <div className="flex gap-3 justify-center">
              <Button onClick={this.handleReload} variant="default" size="lg">
                Reload Application
              </Button>
              <Button onClick={this.handleReset} variant="outline" size="lg">
                Try Resetting
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Higher-order component wrapper for class-based error boundary
 * Use this to easily wrap components with error boundaries
 */
export const withErrorBoundary = (
  WrappedComponent: React.ComponentType<any>,
  errorBoundaryProps?: ErrorBoundaryProps,
) => {
  return function WithErrorBoundary(props: any) {
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
};

export default ErrorBoundary;
