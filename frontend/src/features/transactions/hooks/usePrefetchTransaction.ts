import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePrefetchOnHover } from './usePrefetchQuery';
import { prefetchTransaction, prefetchCategories, prefetchAccount } from '@/lib/prefetch-utils';

/**
 * Transaction list item prefetch hook
 *
 * Provides hover prefetching for transaction rows in lists.
 * When user hovers over a transaction, prefetch the detail data.
 *
 * @example
 * ```tsx
 * function TransactionRow({ transaction }) {
 *   const { onMouseEnter, onMouseLeave } = useTransactionPrefetch(transaction.id);
 *
 *   return (
 *     <div onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
 *       {transaction.description}
 *     </div>
 *   );
 * }
 * ```
 */
export function useTransactionPrefetch(transactionId: string) {
  const prefetch = useCallback(() => {
    prefetchTransaction(transactionId);
  }, [transactionId]);

  return usePrefetchOnHover({
    queryKey: ['transaction', transactionId],
    queryFn: () => import('@services/api').then((m) => m.transactionsApi.getById(transactionId)),
    delay: 200,
  });
}

/**
 * Account list item prefetch hook
 *
 * Provides hover prefetching for account rows in lists.
 *
 * @example
 * ```tsx
 * function AccountRow({ account }) {
 *   const { onMouseEnter, onMouseLeave } = useAccountPrefetch(account.id);
 *
 *   return (
 *     <Link
 *       to={`/accounts/${account.id}`}
 *       onMouseEnter={onMouseEnter}
 *       onMouseLeave={onMouseLeave}
 *     >
 *       {account.name}
 *     </Link>
 *   );
 * }
 * ```
 */
export function useAccountPrefetch(accountId: string) {
  return usePrefetchOnHover({
    queryKey: ['account', accountId],
    queryFn: () => import('@services/api').then((m) => m.accountsApi.getOne(accountId)),
    delay: 200,
  });
}

/**
 * Category prefetch hook for forms
 *
 * Prefetches categories on mount - useful for transaction forms
 * that need category options immediately.
 *
 * @example
 * ```tsx
 * function TransactionForm() {
 *   useCategoriesPrefetch();
 *   // Categories are now available in cache
 * }
 * ```
 */
export function useCategoriesPrefetch() {
  const { prefetch } = usePrefetchOnHover({
    queryKey: ['categories'],
    queryFn: () => import('@services/api').then((m) => m.categoriesApi.getAll()),
    delay: 0, // Prefetch immediately on mount
  });

  // Auto-trigger on mount
  useCallback(() => {
    prefetch();
  }, [prefetch])();

  return { prefetch };
}

/**
 * Prefetch hook for linked account in transactions
 *
 * When showing a transaction that references an account,
 * prefetch that account data in the background.
 *
 * @example
 * ```tsx
 * function TransactionCard({ transaction }) {
 *   useRelatedAccountPrefetch(transaction.accountId);
 *   // Account data is prefetched if accountId exists
 * }
 * ```
 */
export function useRelatedAccountPrefetch(accountId: string | null | undefined) {
  const { prefetch } = usePrefetchOnHover({
    queryKey: ['account', accountId],
    queryFn: () => import('@services/api').then((m) => m.accountsApi.getOne(accountId!)),
    delay: 300,
  });

  // Only prefetch if we have an accountId
  if (accountId) {
    prefetch();
  }
}

/**
 * Combined prefetch for transaction detail navigation
 *
 * Prefetches both the transaction and related data when navigating
 * from a list to detail view.
 *
 * @example
 * ```tsx
 * function TransactionListItem({ transaction }) {
 *   const navigate = useNavigate();
 *   const { handleClick } = useTransactionNavigationPrefetch(transaction.id);
 *
 *   return (
 *     <div onClick={handleClick(() => navigate(`/transactions/${transaction.id}`))}>
 *       {transaction.description}
 *     </div>
 *   );
 * }
 * ```
 */
export function useTransactionNavigationPrefetch(transactionId: string) {
  const prefetchTransactionDetail = usePrefetchOnHover({
    queryKey: ['transaction', transactionId],
    queryFn: () => import('@services/api').then((m) => m.transactionsApi.getById(transactionId)),
    delay: 100,
  });

  const prefetchRelatedAccount = usePrefetchOnHover({
    queryKey: ['transaction', transactionId, 'related'],
    queryFn: () => import('@services/api').then((m) => m.transactionsApi.getSource(transactionId)),
    delay: 150,
  });

  return {
    /** Prefetch all related data */
    prefetchAll: () => {
      prefetchTransactionDetail.prefetch();
      prefetchRelatedAccount.prefetch();
    },
    /** Handlers for mouse events on the row/link */
    handlers: {
      onMouseEnter: () => {
        prefetchTransactionDetail.onMouseEnter();
      },
      onMouseLeave: () => {
        prefetchTransactionDetail.onMouseLeave();
      },
    },
    /** Click handler that prefetches then navigates */
    handleClick: (navigateFn: () => void) => (e: React.MouseEvent) => {
      prefetchTransactionDetail.prefetch();
      navigateFn();
    },
  };
}
