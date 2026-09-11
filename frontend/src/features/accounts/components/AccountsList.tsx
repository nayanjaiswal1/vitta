import { useEffect, useRef } from 'react';
import { AccountWithStatus, AccountActions as AccountActionsType } from '@/types/account.types';
import { AccountRow } from './AccountRow';

interface AccountsListProps {
  accounts: AccountWithStatus[];
  isLoading: boolean;
  onRowClick?: (id: string) => void;
  onLoadMore?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  actions: AccountActionsType;
}

function AccountSkeleton() {
  return (
    <tr className="border-b border-border">
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-muted/10 animate-pulse" />
          <div className="space-y-2">
            <div className="h-4 w-32 bg-muted/10 rounded animate-pulse" />
            <div className="h-3 w-16 bg-muted/10 rounded animate-pulse" />
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="space-y-2">
          <div className="h-4 w-24 bg-muted/10 rounded animate-pulse" />
          <div className="h-3 w-12 bg-muted/10 rounded animate-pulse" />
        </div>
      </td>
      <td className="pl-4 pr-6 py-2.5" />
    </tr>
  );
}

const TABLE_HEADERS = ['Account', 'Balance', 'Actions'];

export function AccountsList({
  accounts,
  isLoading,
  onRowClick,
  onLoadMore,
  hasNextPage,
  isFetchingNextPage,
  actions,
}: AccountsListProps) {
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const sentinelRef = useRef<HTMLTableRowElement>(null);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (!onLoadMore || !hasNextPage) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) onLoadMore();
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onLoadMore, hasNextPage]);

  const thead = (
    <thead>
      <tr className="border-b border-border">
        {TABLE_HEADERS.map((h) => (
          <th
            key={h}
            className={`py-2.5 text-[11px] font-bold tracking-wider text-muted-foreground uppercase ${h === 'Actions' ? 'pl-4 pr-6 text-right' : 'px-4'}`}
          >
            {h}
          </th>
        ))}
      </tr>
    </thead>
  );

  if (isLoading) {
    return (
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          {thead}
          <tbody className="bg-card">
            {Array.from({ length: 5 }).map((_, i) => (
              <AccountSkeleton key={i} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        {thead}
        <tbody className="bg-card">
          {safeAccounts.map((account) => (
            <AccountRow key={account.id} account={account} onClick={onRowClick} actions={actions} />
          ))}

          {safeAccounts.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-10 text-center text-sm text-muted-foreground">
                No accounts found. Create one to get started.
              </td>
            </tr>
          )}

          {/* Infinite scroll sentinel */}
          {hasNextPage && (
            <tr ref={sentinelRef}>
              <td colSpan={3} className="px-4 py-3">
                {isFetchingNextPage && (
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <div className="w-4 h-4 border-2 border-border border-t-primary rounded-full animate-spin" />
                    Loading more accounts...
                  </div>
                )}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
