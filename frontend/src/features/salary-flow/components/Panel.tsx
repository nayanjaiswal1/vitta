import { Button, Card } from '@/design-system';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** A titled card; `min-w-0` lets it shrink inside the page grids instead of overflowing them. */
export function Panel({
  title,
  action,
  className,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn('flex min-w-0 flex-col p-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function ViewAll({ label = 'View All', onClick }: { label?: string; onClick: () => void }) {
  return (
    <Button type="button" variant="link" size="sm" onClick={onClick} className="-mr-3 text-xs">
      {label}
    </Button>
  );
}

/** One line of a money list: icon, name, amount and (optionally) share in %. */
export function AmountRow({
  icon,
  name,
  amount,
  pct,
  className,
  onClick,
}: {
  icon: ReactNode;
  name: string;
  amount: string;
  pct?: number;
  className?: string;
  onClick?: () => void;
}) {
  const row = (
    <>
      {icon}
      <span className="min-w-0 flex-1 truncate text-muted-foreground">{name}</span>
      <span className="shrink-0 font-semibold tabular-nums">{amount}</span>
      {pct !== undefined && (
        <span className="w-9 shrink-0 text-right text-muted-foreground">{Math.round(pct)}%</span>
      )}
    </>
  );
  const layout = 'flex min-w-0 items-center gap-2 text-xs';
  return (
    <li className={className}>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className={cn(
            layout,
            'min-h-11 w-full rounded-md text-left hover:bg-muted/60 lg:min-h-8',
          )}
        >
          {row}
        </button>
      ) : (
        <div className={layout}>{row}</div>
      )}
    </li>
  );
}

/** One part of a column's total: icon, label above a bold amount, and its % on the right. */
export function FlowTile({
  icon,
  label,
  value,
  pct,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  pct: number;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {icon}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-semibold tabular-nums">{value}</p>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">{Math.round(pct)}%</span>
    </div>
  );
}
