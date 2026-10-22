import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export const SAMPLE_CAPTION = 'Sample data';

/** Wrapper for a scene mock: image role with a summary, inner content hidden from readers. */
export function MockFrame({
  label,
  dark,
  accent,
  className,
  children,
}: {
  label: string;
  dark?: boolean;
  accent?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-lg">
      <div
        role="img"
        aria-label={label}
        className={cn(
          'rounded-2xl border border-border bg-card p-5 text-left shadow-2xl text-card-foreground',
          className,
        )}
      >
        <div aria-hidden="true">{children}</div>
      </div>
      <p
        className={cn(
          'mt-3 text-center text-xs',
          dark && 'text-panel-muted',
          accent && 'text-primary-foreground',
          !dark && !accent && 'text-muted-foreground',
        )}
      >
        {SAMPLE_CAPTION}
      </p>
    </div>
  );
}

/** Small tick glyph for mock checkboxes. */
export function Tick({ on = true }: { on?: boolean }) {
  return (
    <span
      className={cn(
        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
        on ? 'border-primary bg-primary text-primary-foreground' : 'border-border-strong',
      )}
    >
      {on && <Check className="h-3 w-3" />}
    </span>
  );
}
