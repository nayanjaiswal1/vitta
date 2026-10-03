import type { CSSProperties, ReactNode } from 'react';
import { Card } from '@/components/ui/card';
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
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function ViewAll({ label = 'View All', onClick }: { label?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-[12px] font-medium text-primary hover:underline"
    >
      {label}
    </button>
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
  const layout = 'flex min-w-0 items-center gap-2 text-[12.5px]';
  return (
    <li className={className}>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className={cn(layout, 'w-full rounded-md text-left hover:bg-muted/60')}
        >
          {row}
        </button>
      ) : (
        <div className={layout}>{row}</div>
      )}
    </li>
  );
}

/** A tinted tile in the flow: icon, label above a bold amount, and its % on the right. */
export function FlowTile({
  icon,
  label,
  value,
  pct,
  className,
  style,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  pct: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn('flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5', className)}
      style={style}
    >
      {icon}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-muted-foreground">{label}</p>
        <p className="truncate text-[15px] font-bold tabular-nums">{value}</p>
      </div>
      <span className="shrink-0 text-[12px] text-muted-foreground">{pct}%</span>
    </div>
  );
}
