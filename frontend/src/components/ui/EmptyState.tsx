import type { LucideIcon } from 'lucide-react';
import { Inbox, FileQuestion, SearchX, AlertCircle } from 'lucide-react';
import { EmptyState as KitEmptyState } from '@nayanjaiswal1/kit/ui/empty-state';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  fullPage?: boolean;
}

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
  const buttonSize = size === 'sm' ? 'sm' : 'default';

  return (
    <KitEmptyState
      icon={<Icon />}
      title={title}
      className={cn(fullPage && 'min-h-[60vh]', className)}
      action={
        action || secondaryAction ? (
          <>
            {action && (
              <Button
                onClick={action.onClick}
                variant={action.variant || 'default'}
                size={buttonSize}
              >
                {action.label}
              </Button>
            )}
            {secondaryAction && (
              <Button onClick={secondaryAction.onClick} variant="outline" size={buttonSize}>
                {secondaryAction.label}
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {description}
    </KitEmptyState>
  );
}

export const EmptyStates = {
  NoData: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState icon={Inbox} title={props.title || 'No data found'} {...props} />
  ),
  NoResults: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState
      icon={SearchX}
      title={props.title || 'No results found'}
      description={props.description || 'Try adjusting your search or filters'}
      {...props}
    />
  ),
  NotFound: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState
      icon={FileQuestion}
      title={props.title || 'Page not found'}
      description={props.description || 'The page you are looking for does not exist'}
      {...props}
    />
  ),
  Error: (props: Omit<EmptyStateProps, 'icon' | 'title'> & { title?: string }) => (
    <EmptyState
      icon={AlertCircle}
      title={props.title || 'Something went wrong'}
      description={props.description || 'An error occurred while loading this content'}
      {...props}
    />
  ),
};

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
  return (
    <div className={cn('flex flex-col items-center justify-center p-8 text-center', className)}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-2xl animate-pulse" />
          <LoadingSpinner
            className="relative"
            size={size === 'sm' ? 'md' : size === 'lg' ? 'xl' : 'lg'}
          />
        </div>
        <p className={cn('text-muted-foreground', size === 'sm' ? 'text-sm' : 'text-base')}>
          {message}
        </p>
      </div>
    </div>
  );
}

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
