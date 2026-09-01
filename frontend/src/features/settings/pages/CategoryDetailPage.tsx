import { useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { categoriesApi, transactionsApi } from '@services/api';
import { ArrowLeft, TrendingUp, TrendingDown, Calendar, DollarSign } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { StatusBar } from '@/components/ui/StatusBar';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { Button } from '@/components/ui/button';
import { QueryBoundary } from '@/design-system';

export default function CategoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { formatLocale } = useCurrency();
  const { setLabel, clearLabel } = useBreadcrumbContext();

  const {
    data: category,
    isLoading: categoryLoading,
    isFetching: categoryFetching,
    isError: categoryError,
    refetch: refetchCategory,
  } = useQuery({
    queryKey: ['category', id],
    queryFn: () => categoriesApi.getOne(id!),
    enabled: !!id,
  });

  const {
    data: transactions,
    isLoading: transactionsLoading,
    isFetching: transactionsFetching,
    isError: transactionsError,
    refetch: refetchTransactions,
  } = useQuery({
    queryKey: ['transactions', { categoryId: id }],
    queryFn: () => transactionsApi.getAll({ categoryId: id }),
    enabled: !!id,
  });

  // Register category name in breadcrumb
  useEffect(() => {
    if (category?.name && id) {
      const path = `/settings/categories/${id}`;
      setLabel(path, category.name);
      return () => clearLabel(path);
    }
  }, [category?.name, id, setLabel, clearLabel]);

  // Calculate stats BEFORE any conditional returns (React hooks must be called in same order)
  const categoryData = category;
  const transactionsList = transactions || [];
  const totalAmount = transactionsList.reduce((sum, t) => sum + Number(t.amount), 0);
  const transactionCount = transactionsList.length;

  const statusBarItems = useMemo(
    () => [
      {
        id: 'count',
        label: 'Transactions',
        value: transactionCount,
        icon: Calendar,
        color: 'hsl(var(--primary))',
      },
      {
        id: 'total',
        label: 'Total Amount',
        value: formatLocale(totalAmount),
        icon: DollarSign,
        color: categoryData?.type === 'income' ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
        details: [
          { label: 'Total Amount', value: formatLocale(totalAmount) },
          {
            label: 'Average per Transaction',
            value:
              transactionCount > 0 ? formatLocale(totalAmount / transactionCount) : formatLocale(0),
          },
        ],
      },
      {
        id: 'type',
        label: 'Type',
        value: categoryData?.type === 'income' ? 'Income' : 'Expense',
        icon: categoryData?.type === 'income' ? TrendingUp : TrendingDown,
        color: categoryData?.type === 'income' ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
      },
    ],
    [transactionCount, totalAmount, categoryData, formatLocale],
  );

  return (
    <QueryBoundary
      isLoading={categoryLoading}
      isFetching={categoryFetching}
      isError={categoryError}
      data={categoryData}
      onRetry={refetchCategory}
      isEmpty={(c) => !c}
      loadingMessage="Loading category details..."
      errorTitle="Failed to load category"
      empty={{
        title: 'Category not found',
        action: { label: 'Go Back', onClick: () => navigate(-1) },
      }}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button onClick={() => navigate(-1)} variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-3 flex-1">
            <div
              className="h-12 w-12 rounded-full flex items-center justify-center"
              style={{ backgroundColor: categoryData?.color || 'hsl(var(--primary))' }}
            >
              {categoryData?.icon && <span className="text-2xl">{categoryData.icon}</span>}
            </div>
            <div>
              <p className="text-sm text-muted-foreground capitalize">
                {categoryData?.type} Category
              </p>
            </div>
          </div>
        </div>

        {/* Transactions List */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Transactions</h2>

          <QueryBoundary
            isLoading={transactionsLoading}
            isFetching={transactionsFetching}
            isError={transactionsError}
            data={transactions}
            onRetry={refetchTransactions}
            loadingMessage="Loading transactions..."
            errorTitle="Failed to load transactions"
            empty={{ title: 'No transactions in this category yet' }}
          >
            <div className="space-y-2">
              {transactionsList.map((transaction: any) => (
                <div
                  key={transaction.id}
                  onClick={() => navigate(`/transactions?id=${transaction.id}`)}
                  className="rounded-lg border border-border bg-card p-4 hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {transaction.type === 'income' ? (
                          <TrendingUp className="h-5 w-5 text-success text-success" />
                        ) : (
                          <TrendingDown className="h-5 w-5 text-destructive text-destructive" />
                        )}
                        <div className="flex-1">
                          <h4 className="font-medium text-foreground">{transaction.description}</h4>
                          <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
                            <span>{new Date(transaction.date).toLocaleDateString()}</span>
                            {transaction.account && <span>• {transaction.account.name}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-lg font-semibold ${
                          transaction.type === 'income'
                            ? 'text-success text-success'
                            : 'text-destructive text-destructive'
                        }`}
                      >
                        {transaction.type === 'income' ? '+' : '-'}
                        {formatLocale(transaction.amount)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </QueryBoundary>
        </div>

        {/* Excel-style Status Bar */}
        {transactionsList.length > 0 && <StatusBar items={statusBarItems} />}
      </div>
    </QueryBoundary>
  );
}
