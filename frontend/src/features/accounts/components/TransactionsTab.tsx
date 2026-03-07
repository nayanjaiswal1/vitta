import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionsApi, accountsApi, categoriesApi, tagsApi } from '@services/api';
import { Search, X } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { ElegantTransactionTable } from '@/features/transactions/components/ElegantTransactionTable';
import { toast } from 'react-hot-toast';

interface TransactionsTabProps {
  accountId: string;
}

type FilterType = 'all' | 'income' | 'expense';

export const TransactionsTab = ({ accountId }: TransactionsTabProps) => {
  const { formatLocale } = useCurrency();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');

  // Fetch transactions
  const { data: transactionsResponse, isLoading: isLoadingTransactions } = useQuery({
    queryKey: ['transactions', { accountId }],
    queryFn: () => transactionsApi.getAll({ accountId }),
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
  const { data: tagsResponse } = useQuery({
    queryKey: ['tags'],
    queryFn: () => tagsApi.getAll(),
  });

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
  const updateTransactionMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => transactionsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['account', accountId] });
      toast.success('Transaction updated');
    },
    onError: () => toast.error('Failed to update transaction'),
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: (id: string) => transactionsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['account', accountId] });
      toast.success('Transaction deleted');
    },
    onError: () => toast.error('Failed to delete transaction'),
  });

  // Filter transactions
  const transactions = useMemo(() => {
    let filtered = [...allTransactions];

    if (filterType !== 'all') {
      filtered = filtered.filter((txn: any) => txn.type === filterType);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (txn: any) =>
          txn.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          txn.category?.name?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    return filtered;
  }, [allTransactions, searchTerm, filterType]);

  const handleEdit = (transaction: any) => {
    // This is handled by inline editing in the table usually,
    // but if the table triggers this for a full edit modal:
    console.log('Edit transaction', transaction);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      deleteTransactionMutation.mutate(id);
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
          <div key={i} className="animate-pulse bg-gray-100 h-16 rounded-lg"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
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
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-muted-foreground p-1 hover:bg-gray-200 rounded-full transition-colors"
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
                  ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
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
