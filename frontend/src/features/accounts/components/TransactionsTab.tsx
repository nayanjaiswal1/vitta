import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { transactionsApi, accountsApi, categoriesApi } from '@services/api';
import { Search, X } from 'lucide-react';
import { Button } from '@/design-system';
import { TransactionTable } from '@/features/transactions/components/TransactionTable';
import { extractArrayData } from '@/utils/response';
import type { Account } from '@/types/entities';

interface TransactionsTabProps {
  accountId: string;
}

type FilterType = 'all' | 'income' | 'expense';

export const TransactionsTab = ({ accountId }: TransactionsTabProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');

  // Fetch transactions with backend filtering
  const { data: transactionsResponse, isLoading: isLoadingTransactions } = useQuery({
    queryKey: [
      'transactions',
      {
        accountId,
        type: filterType !== 'all' ? filterType : undefined,
        search: searchTerm || undefined,
      },
    ],
    queryFn: () =>
      transactionsApi.getAll({
        accountId,
        type: filterType !== 'all' ? filterType : undefined,
        search: searchTerm || undefined,
      }),
    enabled: !!accountId,
  });

  // Fetch accounts
  const { data: accountsResponse } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });

  // Fetch categories
  const { data: categoriesResponse } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const allTransactions = extractArrayData(transactionsResponse);
  const accounts = extractArrayData(accountsResponse) as Account[];
  const categories = extractArrayData(categoriesResponse);

  if (isLoadingTransactions) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse bg-muted/10 h-16 rounded-lg"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            aria-label="Search transactions"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search transactions..."
            className="w-full pl-10 pr-10 py-2.5 bg-muted border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          {searchTerm && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Clear search"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 h-6 w-6"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          {(['all', 'income', 'expense'] as FilterType[]).map((type) => (
            <Button
              key={type}
              variant={filterType === type ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterType(type)}
              className="rounded-full whitespace-nowrap"
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Transactions table */}
      <TransactionTable
        transactions={allTransactions}
        accounts={accounts}
        categories={categories}
        loading={isLoadingTransactions}
        defaultAccountId={accountId}
      />
    </div>
  );
};
