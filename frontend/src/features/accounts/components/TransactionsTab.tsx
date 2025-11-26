import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { transactionsApi } from '@services/api';
import { ArrowUpRight, ArrowDownLeft, Calendar, Search, Filter, X } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface TransactionsTabProps {
  accountId: string;
}

type FilterType = 'all' | 'income' | 'expense';

export const TransactionsTab = ({ accountId }: TransactionsTabProps) => {
  const { formatLocale } = useCurrency();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');

  // Fetch transactions for this account
  const { data: transactionsResponse, isLoading } = useQuery({
    queryKey: ['transactions', { accountId }],
    queryFn: () => transactionsApi.getAll({ accountId }),
    enabled: !!accountId,
  });

  const allTransactions = transactionsResponse?.data || [];

  // Filter transactions
  const transactions = useMemo(() => {
    let filtered = [...allTransactions];

    if (filterType !== 'all') {
      filtered = filtered.filter((txn: any) => txn.type === filterType);
    }

    if (searchTerm) {
      filtered = filtered.filter((txn: any) =>
        txn.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        txn.category?.name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered.sort((a: any, b: any) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [allTransactions, searchTerm, filterType]);

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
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
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search transactions..."
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          {(['all', 'income', 'expense'] as FilterType[]).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filterType === type
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction Count */}
      <div className="text-sm text-gray-600">
        {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
      </div>

      {/* Transactions List */}
      {transactions.length === 0 ? (
        <div className="py-12 text-center bg-gray-50 rounded-lg">
          <p className="text-gray-500">No transactions found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {transactions.map((transaction: any) => (
            <div
              key={transaction.id}
              className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {transaction.type === 'income' ? (
                    <ArrowDownLeft className="h-5 w-5 text-green-600" />
                  ) : (
                    <ArrowUpRight className="h-5 w-5 text-red-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">
                    {transaction.description || 'Untitled'}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                    <span>{formatDate(transaction.date)}</span>
                    {transaction.category && (
                      <>
                        <span>•</span>
                        <span>{transaction.category.name}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-4">
                <p className={`text-lg font-semibold ${
                  transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {transaction.type === 'income' ? '+' : '-'}
                  {formatLocale(Math.abs(Number(transaction.amount)))}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
