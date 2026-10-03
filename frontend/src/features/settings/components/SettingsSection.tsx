import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SettingsSectionProps {
  title: ReactNode;
  description?: ReactNode;
  /** Buttons/badges shown at the right of the header. */
  action?: ReactNode;
  children?: ReactNode;
  tone?: 'default' | 'danger';
  /** Drop body padding, for edge-to-edge lists that bring their own row padding. */
  flush?: boolean;
}

/** One bordered card per settings topic: compact header, then rows or a list. */
export function SettingsSection({
  title,
  description,
  action,
  children,
  tone = 'default',
  flush = false,
}: SettingsSectionProps) {
  const danger = tone === 'danger';
  return (
    <section
      className={cn(
        'overflow-hidden rounded-lg border bg-card',
        danger ? 'border-destructive/40' : 'border-border',
      )}
    >
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap',
          children && 'border-b',
          danger ? 'border-destructive/30 bg-destructive/5' : 'border-border',
        )}
      >
        <div className="min-w-0">
          <h2
            className={cn('text-sm font-semibold', danger ? 'text-destructive' : 'text-foreground')}
          >
            {title}
          </h2>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </header>
      {children && <div className={flush ? undefined : 'px-4 py-1'}>{children}</div>}
    </section>
  );
}

interface SettingRowProps {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}

/** Label + hint on the left, the control on the right; stacks on mobile. Rows divide themselves. */
export function SettingRow({ label, hint, children }: SettingRowProps) {
  return (
    <div className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 sm:max-w-sm">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

/** A divided list row for flush sections (sessions, tokens, connections…). */
export function SettingsListItem({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-t border-border px-4 py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      {children}
    </div>
  );
}
