import { useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { tagsApi, transactionsApi } from '@services/api';
import { ArrowLeft, TrendingUp, TrendingDown, Calendar, Tag } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { StatusBar } from '@/components/ui/StatusBar';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { Button } from '@/components/ui/button';
import { QueryBoundary } from '@/design-system';

export default function TagDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { formatLocale } = useCurrency();
  const { setLabel, clearLabel } = useBreadcrumbContext();

  const {
    data: tag,
    isLoading: tagLoading,
    isFetching: tagFetching,
    isError: tagError,
    refetch: refetchTag,
  } = useQuery({
    queryKey: ['tag', id],
    queryFn: () => tagsApi.getOne(id!),
    enabled: !!id,
  });

  const {
    data: transactions,
    isLoading: transactionsLoading,
    isFetching: transactionsFetching,
    isError: transactionsError,
    refetch: refetchTransactions,
  } = useQuery({
    queryKey: ['transactions', { tagId: id }],
    queryFn: () => transactionsApi.getAll({ tagId: id }),
    enabled: !!id,
  });

  // Register tag name in breadcrumb
  useEffect(() => {
    if (tag?.name && id) {
      const path = `/settings/tags/${id}`;
      setLabel(path, tag.name);
      return () => clearLabel(path);
    }
  }, [tag?.name, id, setLabel, clearLabel]);

  // Calculate stats BEFORE any conditional returns
  const tagData = tag;
  const transactionsList = transactions || [];
  const transactionCount = transactionsList.length;
  const totalIncome = transactionsList
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = transactionsList
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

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
        id: 'income',
        label: 'Income',
        value: formatLocale(totalIncome),
        icon: TrendingUp,
        color: 'hsl(var(--success))',
        details: [
          { label: 'Total Income', value: formatLocale(totalIncome) },
          {
            label: 'Income Count',
            value: transactionsList.filter((t) => t.type === 'income').length,
          },
        ],
      },
      {
        id: 'expense',
        label: 'Expense',
        value: formatLocale(totalExpense),
        icon: TrendingDown,
        color: 'hsl(var(--destructive))',
        details: [
          { label: 'Total Expense', value: formatLocale(totalExpense) },
          {
            label: 'Expense Count',
            value: transactionsList.filter((t) => t.type === 'expense').length,
          },
        ],
      },
      {
        id: 'net',
        label: 'Net',
        value: formatLocale(Math.abs(totalIncome - totalExpense)),
        icon: totalIncome - totalExpense >= 0 ? TrendingUp : TrendingDown,
        color: totalIncome - totalExpense >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
      },
    ],
    [transactionCount, totalIncome, totalExpense, transactionsList, formatLocale],
  );

  return (
    <QueryBoundary
      isLoading={tagLoading}
      isFetching={tagFetching}
      isError={tagError}
      data={tagData}
      onRetry={refetchTag}
      isEmpty={(t) => !t}
      loadingMessage="Loading tag details..."
      errorTitle="Failed to load tag"
      empty={{
        icon: Tag,
        title: 'Tag not found',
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
              style={{ backgroundColor: tagData?.color || 'hsl(var(--primary))' }}
            >
              <Tag className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Tag</p>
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
            empty={{ title: 'No transactions with this tag yet' }}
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
                            {transaction.category && <span>• {transaction.category.name}</span>}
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
