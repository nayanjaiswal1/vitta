import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { SortDirection } from '@/types/common.types';

export interface MainColumn<T = any> {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  sortable?: boolean;
  className?: string;
  render?: (value: any, row: T) => ReactNode;
}

export interface MainTableHeaderLink {
  label: string;
  onClick?: () => void;
}

export interface MainTableProps<T = any> {
  columns: MainColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  title?: string;
  subtitle?: string;
  badgeCount?: number | string;
  headerLink?: MainTableHeaderLink;
  loading?: boolean;
  loadingRows?: number;
  emptyMessage?: string;
  emptyAction?: { label: string; onClick: () => void };
  onRowClick?: (row: T) => void;
  dense?: boolean;
  className?: string;
  footer?: ReactNode;
}

function alignClass(align?: MainColumn['align']) {
  if (align === 'right') return 'text-right';
  if (align === 'center') return 'text-center';
  return 'text-left';
}

export function MainTable<T = any>({
  columns,
  data,
  keyExtractor,
  title,
  subtitle,
  badgeCount,
  headerLink,
  loading = false,
  loadingRows = 5,
  emptyMessage = 'No data yet',
  emptyAction,
  onRowClick,
  dense = false,
  className,
  footer,
}: MainTableProps<T>) {
  const [sort, setSort] = useState<{ field: string; direction: SortDirection } | null>(null);

  const sortedData = useMemo(() => {
    if (!sort) return data;
    const copy = [...data];
    copy.sort((a: any, b: any) => {
      const av = a[sort.field];
      const bv = b[sort.field];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return sort.direction === 'asc' ? av - bv : bv - av;
      }
      const as = String(av).toLowerCase();
      const bs = String(bv).toLowerCase();
      if (as < bs) return sort.direction === 'asc' ? -1 : 1;
      if (as > bs) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [data, sort]);

  const toggleSort = (col: MainColumn<T>) => {
    if (!col.sortable) return;
    setSort((prev) => {
      if (!prev || prev.field !== col.key) return { field: col.key, direction: 'asc' };
      if (prev.direction === 'asc') return { field: col.key, direction: 'desc' };
      return null;
    });
  };

  const cellPad = dense ? 'px-4 py-2' : 'px-4 py-2.5';
  const colSpan = columns.length;

  return (
    <Card className={cn('overflow-hidden', className)}>
      {(title || headerLink) && (
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5">
          <div className="flex min-w-0 items-center gap-2">
            {title && (
              <h3 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
                {title}
                {subtitle && (
                  <span className="ml-1.5 font-normal text-muted-foreground">{subtitle}</span>
                )}
              </h3>
            )}
            {badgeCount !== undefined && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[11px] font-semibold text-destructive-foreground">
                {badgeCount}
              </span>
            )}
          </div>
          {headerLink && (
            <button
              type="button"
              onClick={headerLink.onClick}
              className="shrink-0 text-[13px] font-medium text-primary hover:underline"
            >
              {headerLink.label}
            </button>
          )}
        </div>
      )}

      <div className="mt-1 overflow-x-auto">
        <table className="w-full border-collapse text-sm" role="table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={col.width ? { width: col.width } : undefined}
                  className={cn(
                    'whitespace-nowrap px-4 py-2 text-[12px] font-medium text-muted-foreground',
                    alignClass(col.align),
                    col.sortable && 'cursor-pointer select-none hover:text-foreground',
                    col.className,
                  )}
                  onClick={col.sortable ? () => toggleSort(col) : undefined}
                >
                  <span
                    className={cn(
                      'inline-flex items-center gap-1',
                      col.align === 'right' && 'flex-row-reverse',
                      col.align === 'center' && 'justify-center',
                    )}
                  >
                    {col.label}
                    {col.sortable &&
                      (sort?.field === col.key ? (
                        sort.direction === 'asc' ? (
                          <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowDown className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-40" />
                      ))}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: loadingRows }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="border-t border-border/60">
                  {columns.map((col) => (
                    <td key={col.key} className={cellPad}>
                      <Skeleton className="h-4 w-full max-w-[120px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : sortedData.length === 0 ? (
              <tr className="border-t border-border/60">
                <td colSpan={colSpan} className="px-4 py-8 text-center">
                  <p className="text-sm text-muted-foreground">{emptyMessage}</p>
                  {emptyAction && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-3"
                      onClick={emptyAction.onClick}
                    >
                      {emptyAction.label}
                    </Button>
                  )}
                </td>
              </tr>
            ) : (
              sortedData.map((row) => (
                <tr
                  key={keyExtractor(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    'border-t border-border/60 transition-colors hover:bg-muted/50',
                    // eslint-disable-next-line no-undefined
                    onRowClick ? 'cursor-pointer' : undefined,
                  )}
                >
                  {columns.map((col) => {
                    const value = (row as any)[col.key];
                    const content = col.render ? col.render(value, row) : value;
                    return (
                      <td
                        key={col.key}
                        className={cn(cellPad, alignClass(col.align), col.className)}
                      >
                        {content}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer && <div className="border-t border-border/60 px-4 py-3">{footer}</div>}
    </Card>
  );
}

// ---------- Reusable cell helpers matching the Salary Flow screenshot ----------

export function MainTableAmount({ value, className }: { value: number; className?: string }) {
  const isNegative = value < 0;
  const isPositive = value > 0;
  const abs = Math.abs(value).toLocaleString('en-IN');
  return (
    <span
      className={cn(
        'whitespace-nowrap text-[13px] font-semibold tabular-nums',
        isNegative && 'text-destructive',
        isPositive && value > 1000 ? 'text-success' : undefined,
        !isNegative && !isPositive && 'text-foreground',
        className,
      )}
    >
      {isNegative ? `-${'\u20B9'}${abs}` : isPositive ? `+${'\u20B9'}${abs}` : `₹${abs}`}
    </span>
  );
}

const CATEGORY_TONES: Record<string, string> = {
  food: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
  shopping: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
  bills: 'bg-blue-500/10 text-blue-700 border-blue-500/20',
  transfer: 'bg-muted text-muted-foreground border-border',
  income: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
  transport: 'bg-violet-500/10 text-violet-700 border-violet-500/20',
  health: 'bg-red-500/10 text-red-600 border-red-500/20',
};

export function MainTableCategoryBadge({ label, icon }: { label: string; icon?: ReactNode }) {
  const key = label
    .toLowerCase()
    .split(' ')[0]
    .replace(/[^a-z]/g, '');
  const tone = CATEGORY_TONES[key] ?? 'bg-muted text-muted-foreground border-border';
  return (
    <Badge variant="outline" className={cn('whitespace-nowrap border font-medium', tone)}>
      {icon}
      {label}
    </Badge>
  );
}

export function MainTableAction({
  label = 'Categorize',
  onClick,
}: {
  label?: string;
  onClick?: () => void;
}) {
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="h-7 border-primary/40 px-3 text-[12px] font-medium text-primary hover:bg-primary/5"
    >
      {label}
    </Button>
  );
}
