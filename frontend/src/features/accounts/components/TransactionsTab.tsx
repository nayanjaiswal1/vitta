import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionsApi, accountsApi, categoriesApi } from '@services/api';
import { Search, X } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { ElegantTransactionTable } from '@/features/transactions/components/ElegantTransactionTable';
import { toast } from 'react-hot-toast';
import { useTags } from '@/features/tags/hooks/useTags';
import {
  useUpdateTransaction,
  useDeleteTransaction,
} from '@/features/transactions/hooks/useTransactionMutations';

interface TransactionsTabProps {
  accountId: string;
}

type FilterType = 'all' | 'income' | 'expense';

export const TransactionsTab = ({ accountId }: TransactionsTabProps) => {
  const { formatLocale } = useCurrency();
  const queryClient = useQueryClient();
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

  // Fetch tags
  const { data: tagsResponse } = useTags();

  const allTransactions = Array.isArray(transactionsResponse) ? transactionsResponse : [];
  const accountsRaw: any = accountsResponse;
  const accounts = Array.isArray(accountsRaw)
    ? accountsRaw
    : Array.isArray(accountsRaw?.accounts)
      ? accountsRaw.accounts
      : [];
  const categories = Array.isArray(categoriesResponse) ? categoriesResponse : [];
  const tags = Array.isArray(tagsResponse) ? tagsResponse : [];

  // Mutations
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const handleEdit = (transaction: any) => {
    // Edit handled inline in table
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      deleteTransaction.mutate(id);
    }
  };

  const handleBulkUpdate = async (changes: { id: string; data: any }[]) => {
    try {
      const versionById = new Map(
        allTransactions.map((transaction: any) => [transaction.id, transaction.version]),
      );

      await Promise.all(
        changes.map(({ id, data }) =>
          transactionsApi.update(id, {
            ...data,
            version: data.version ?? versionById.get(id),
          }),
        ),
      );
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['account', accountId] });
      toast.success('Transactions updated successfully');
    } catch (error) {
      console.error('Bulk update failed', error);
      toast.error('Failed to update some transactions');
      throw error;
    }
  };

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
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search transactions..."
            className="w-full pl-10 pr-10 py-2.5 bg-muted border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-muted-foreground p-1 hover:bg-muted/10 rounded-full transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          {(['all', 'income', 'expense'] as FilterType[]).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                filterType === type
                  ? 'bg-muted/10 text-white bg-white text-muted shadow-sm'
                  : 'bg-background border border-border text-muted-foreground hover:bg-muted'
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Elegant Table */}
      <ElegantTransactionTable
        transactions={transactions}
        accounts={accounts}
        categories={categories}
        tags={tags}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onBulkUpdate={handleBulkUpdate}
        loading={isLoadingTransactions}
        hiddenColumns={['accountId']}
      />
    </div>
  );
};
