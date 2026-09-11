/**
 * Empty State Component
 * Reusable component for displaying empty states across the application
 */

import { LucideIcon, Inbox, FileQuestion, SearchX, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  /**
   * Icon to display (defaults to Inbox)
   */
  icon?: LucideIcon;

  /**
   * Title of the empty state
   */
  title: string;

  /**
   * Description text
   */
  description?: string;

  /**
   * Primary action button
   */
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };

  /**
   * Secondary action button
   */
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };

  /**
   * Size variant
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * Custom className
   */
  className?: string;

  /**
   * Center the state in the page's available space instead of sitting at the top
   */
  fullPage?: boolean;
}

const sizeConfig = {
  sm: {
    icon: 'h-12 w-12',
    title: 'text-lg',
    description: 'text-sm',
    spacing: 'gap-3',
    padding: 'p-6',
  },
  md: {
    icon: 'h-16 w-16',
    title: 'text-xl',
    description: 'text-base',
    spacing: 'gap-4',
    padding: 'p-8',
  },
  lg: {
    icon: 'h-20 w-20',
    title: 'text-2xl',
    description: 'text-lg',
    spacing: 'gap-6',
    padding: 'p-12',
  },
};

/**
 * Reusable empty state component
 *
 * @example
 * ```tsx
 * // Simple empty state
 * <EmptyState
 *   title="No transactions found"
 *   description="Get started by adding your first transaction"
 * />
 *
 * // With action button
 * <EmptyState
 *   icon={Plus}
 *   title="No budgets created"
 *   description="Create your first budget to start tracking spending"
 *   action={{
 *     label: "Create Budget",
 *     onClick: () => setIsOpen(true)
 *   }}
 * />
 *
 * // With multiple actions
 * <EmptyState
 *   title="No results found"
 *   action={{ label: "Clear filters", onClick: clearFilters }}
 *   secondaryAction={{ label: "Reset", onClick: reset }}
 * />
 * ```
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  secondaryAction,
  size = 'md',
  className,
  fullPage = false,
}: EmptyStateProps) {
  const config = sizeConfig[size];

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        config.padding,
        fullPage && 'min-h-[60vh]',
        className,
      )}
    >
      <div className={cn('flex flex-col items-center', config.spacing)}>
        <div className={cn('rounded-full bg-muted p-4 text-muted-foreground', config.icon)}>
          <Icon className="h-full w-full" />
        </div>

        <div className="space-y-2">
          <h3 className={cn('font-semibold text-foreground', config.title)}>{title}</h3>

          {description && (
            <p className={cn('text-muted-foreground max-w-sm', config.description)}>
              {description}
            </p>
          )}
        </div>

        {(action || secondaryAction) && (
          <div className="flex items-center gap-3 mt-2">
            {action && (
              <Button onClick={action.onClick} variant={action.variant || 'default'}>
                {action.label}
              </Button>
            )}

            {secondaryAction && (
              <Button onClick={secondaryAction.onClick} variant="outline">
                {secondaryAction.label}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Preset empty states for common scenarios
 */
export const EmptyStates = {
  /**
   * No data found empty state
   */
  NoData: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState icon={Inbox} title={props.title || 'No data found'} {...props} />
  ),

  /**
   * No search results empty state
   */
  NoResults: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState
      icon={SearchX}
      title={props.title || 'No results found'}
      description={props.description || 'Try adjusting your search or filters'}
      {...props}
    />
  ),

  /**
   * Not found (404) empty state
   */
  NotFound: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState
      icon={FileQuestion}
      title={props.title || 'Page not found'}
      description={props.description || 'The page you are looking for does not exist'}
      {...props}
    />
  ),

  /**
   * Error empty state
   */
  Error: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState
      icon={AlertCircle}
      title={props.title || 'Something went wrong'}
      description={props.description || 'An error occurred while loading this content'}
      {...props}
    />
  ),
};

/**
 * Loading State Component
 */
interface LoadingStateProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function LoadingState({
  message = 'Loading...',
  size = 'md',
  className,
}: LoadingStateProps) {
  const config = sizeConfig[size];

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        config.padding,
        className,
      )}
    >
      <div className={cn('flex flex-col items-center gap-4')}>
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
          <div
            className={cn(
              'relative animate-spin rounded-full border-4 border-primary border-t-transparent',
              size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-16 w-16' : 'h-12 w-12',
            )}
          />
        </div>
        <p className={cn('text-muted-foreground', config.description)}>{message}</p>
      </div>
    </div>
  );
}

/**
 * Error State Component
 */
interface ErrorStateProps {
  title?: string;
  description?: string;
  retry?: () => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Failed to load data. Please try again.',
  retry,
  size = 'md',
  className,
}: ErrorStateProps) {
  return (
    <EmptyState
      icon={AlertCircle}
      title={title}
      description={description}
      size={size}
      className={cn('rounded-xl border border-destructive/20 bg-destructive/5', className)}
      action={retry ? { label: 'Try Again', onClick: retry } : undefined}
    />
  );
}
