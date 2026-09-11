import React, { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
  RowSelectionState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Checkbox } from '@/design-system';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';
import { EmptyState, LoadingState } from '@/components/ui/EmptyState';

interface ElegantTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  rowActions?: {
    label: string;
    action: string;
    icon?: React.ReactNode;
    className?: string;
    separator?: 'before' | 'after';
  }[];
  onRowAction?: (action: string, row: T) => void;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  emptyAction?: { label: string; onClick: () => void };
  emptyFullPage?: boolean;
  isLoading?: boolean;
  virtualize?: boolean;
  estimatedRowHeight?: number;
  tableLayout?: 'auto' | 'fixed';
  useFixedWidth?: boolean;
  actionsHeader?: string;
  actionsColumnWidth?: number;
  enableRowSelection?: boolean;
  rowSelection?: RowSelectionState;
  onSelectionChange?: (selection: RowSelectionState) => void;
}

export function ElegantTable<T>({
  data,
  columns,
  rowActions,
  onRowAction,
  onRowClick,
  emptyMessage = 'No data',
  emptyAction,
  emptyFullPage = false,
  isLoading = false,
  virtualize = false,
  estimatedRowHeight = 40,
  tableLayout = 'auto',
  enableRowSelection = false,
  rowSelection = {},
  onSelectionChange,
}: ElegantTableProps<T>) {
  const tableContainerRef = React.useRef<HTMLDivElement>(null);

  // Add selection column if enabled
  const finalColumns = useMemo<ColumnDef<T>[]>(() => {
    const cols: ColumnDef<T>[] = [];

    if (enableRowSelection) {
      cols.push({
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
          />
        ),
        size: 40,
      } as ColumnDef<T>);
    }

    cols.push(...columns);

    if (rowActions && rowActions.length > 0) {
      cols.push({
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => {
          const menuActions: MenuActionItem[] = rowActions.map((action) => {
            // Handle both LucideIcon and ReactNode icon types
            const iconComponent =
              action.icon && typeof action.icon === 'object' && 'render' in action.icon
                ? action.icon
                : action.icon;

            return {
              id: action.action,
              icon: iconComponent || (() => null),
              label: action.label,
              onClick: () => onRowAction?.(action.action, row.original),
              className: action.className,
              separator: action.separator,
            };
          });

          return (
            <ConfigDrivenMenu
              label=""
              actions={menuActions}
              size="sm"
              triggerIcon="horizontal"
              width="w-48"
              contentClassName="text-xs"
            />
          );
        },
        size: 80,
      } as ColumnDef<T>);
    }

    return cols;
  }, [columns, rowActions, onRowAction, enableRowSelection]);

  const table = useReactTable({
    data,
    columns: finalColumns,
    getCoreRowModel: getCoreRowModel(),
    enableRowSelection,
    state: {
      rowSelection,
    },
    onRowSelectionChange: onSelectionChange,
    getRowId: (row, index) => {
      const anyRow = row as any;
      return anyRow.id || String(index);
    },
  });

  const { rows } = table.getRowModel();

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => estimatedRowHeight,
    overscan: 10,
    enabled: virtualize,
  });

  if (isLoading) {
    return <LoadingState />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyMessage} action={emptyAction} fullPage={emptyFullPage} />;
  }

  return (
    <div
      ref={tableContainerRef}
      className="relative w-full overflow-auto"
      style={{ height: virtualize ? '100%' : 'auto' }}
    >
      <table
        className="w-full border-collapse"
        style={{ tableLayout: tableLayout === 'fixed' ? 'fixed' : 'auto' }}
      >
        <thead className="sticky top-0 z-10 bg-muted">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const align = (header.column.columnDef.meta as any)?.align;
                const alignClass =
                  align === 'center'
                    ? 'text-center'
                    : align === 'right'
                      ? 'text-right'
                      : 'text-left';
                return (
                  <th
                    key={header.id}
                    className={`border-b px-4 py-3 text-sm font-medium text-muted-foreground ${alignClass}`}
                    style={{
                      width: header.column.columnDef.size
                        ? `${header.column.columnDef.size}px`
                        : undefined,
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {virtualize ? (
            <>
              <tr style={{ height: `${rowVirtualizer.getTotalSize()}px` }}>
                <td />
              </tr>
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = rows[virtualRow.index];
                return (
                  <tr
                    key={row.id}
                    className="border-b hover:bg-muted/50 cursor-pointer"
                    onClick={() => onRowClick?.(row.original)}
                    style={{
                      position: 'absolute',
                      transform: `translateY(${virtualRow.start}px)`,
                      width: '100%',
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-2 text-sm">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </>
          ) : (
            rows.map((row) => (
              <tr
                key={row.id}
                className="border-b hover:bg-muted/50 cursor-pointer"
                onClick={() => onRowClick?.(row.original)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2 text-sm">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
