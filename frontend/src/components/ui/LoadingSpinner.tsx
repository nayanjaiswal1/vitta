/**
 * Loading Spinner Component
 * Reusable loading indicator to replace duplicated loading states
 */

import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  /**
   * Size variant of the spinner
   */
  size?: 'sm' | 'md' | 'lg' | 'xl';

  /**
   * Optional message to display below spinner
   */
  message?: string;

  /**
   * Center the spinner in a container
   */
  centered?: boolean;

  /**
   * Full page spinner (covers viewport)
   */
  fullPage?: boolean;

  /**
   * Spinner colour: 'primary' (default) or 'current' to inherit text colour (e.g. inside buttons)
   */
  tone?: 'primary' | 'current';

  /**
   * Custom className for container
   */
  className?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-8 w-8',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

const containerHeightClasses = {
  sm: 'min-h-[100px]',
  md: 'min-h-[200px]',
  lg: 'min-h-[400px]',
  xl: 'min-h-[600px]',
};

/**
 * Reusable loading spinner component
 *
 * @example
 * ```tsx
 * // Simple spinner
 * <LoadingSpinner />
 *
 * // With message
 * <LoadingSpinner message="Loading transactions..." />
 *
 * // Large centered spinner
 * <LoadingSpinner size="lg" centered message="Loading account details..." />
 *
 * // Full page spinner
 * <LoadingSpinner fullPage message="Initializing application..." />
 * ```
 */
export function LoadingSpinner({
  size = 'md',
  message,
  centered = false,
  fullPage = false,
  tone = 'primary',
  className,
}: LoadingSpinnerProps) {
  const spinner = (
    <div className="flex flex-col items-center gap-3">
      <Loader2
        className={cn('animate-spin', tone === 'primary' && 'text-primary', sizeClasses[size])}
      />
      {message && (
        <p
          className={cn(
            'text-muted-foreground',
            size === 'sm' && 'text-sm',
            size === 'lg' && 'text-lg',
            size === 'xl' && 'text-xl',
          )}
        >
          {message}
        </p>
      )}
    </div>
  );

  if (fullPage) {
    return (
      <div
        className={cn(
          'fixed inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50',
          className,
        )}
      >
        {spinner}
      </div>
    );
  }

  if (centered) {
    return (
      <div
        className={cn('flex items-center justify-center', containerHeightClasses[size], className)}
      >
        {spinner}
      </div>
    );
  }

  return <div className={className}>{spinner}</div>;
}

/**
 * Inline loading spinner for buttons and small spaces
 */
export function LoadingDots({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]"></div>
      <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]"></div>
      <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-current"></div>
    </div>
  );
}

/**
 * Loading skeleton for table rows
 */
export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center space-x-4">
          <div className="h-12 w-12 animate-pulse rounded-full bg-muted"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 animate-pulse rounded bg-muted"></div>
            <div className="h-3 w-3/4 animate-pulse rounded bg-muted"></div>
          </div>
        </div>
      ))}
    </div>
  );
}
