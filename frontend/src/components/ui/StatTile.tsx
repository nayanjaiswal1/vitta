import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const TONE = {
  success: 'bg-success/10 text-success',
  primary: 'bg-primary/10 text-primary',
  warning: 'bg-warning/10 text-warning',
  destructive: 'bg-destructive/10 text-destructive',
  muted: 'bg-muted text-muted-foreground',
};

interface StatTileProps {
  label: string;
  value: string | number;
  tone: keyof typeof TONE;
  icon: LucideIcon;
  /** Colours the value itself, e.g. income green. */
  valueClassName?: string;
}

/** A small summary figure with a tinted icon — used for page-level totals. */
export function StatTile({ label, value, tone, icon: Icon, valueClassName }: StatTileProps) {
  return (
    <Card className="flex items-center gap-3 p-3 sm:p-4">
      <span
        className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', TONE[tone])}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p
          className={cn(
            'truncate text-lg font-semibold tabular-nums text-foreground sm:text-xl',
            valueClassName,
          )}
        >
          {value}
        </p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </Card>
  );
}
