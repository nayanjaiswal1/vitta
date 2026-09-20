import { Edit, Trash2, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { useCurrency } from '@/hooks/useCurrency';
import { EmptyState, LoadingState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/button';
import type { Investment } from '@/types';

interface InvestmentsTableProps {
  investments: Investment[] | undefined;
  isLoading: boolean;
  onEdit: (investment: Investment) => void;
  onDelete: (id: string) => void;
  onAddFirst: () => void;
  fullPageEmptyState?: boolean;
}

export function InvestmentsTable({
  investments,
  isLoading,
  onEdit,
  onDelete,
  onAddFirst,
  fullPageEmptyState,
}: InvestmentsTableProps) {
  const { symbol } = useCurrency();

  if (isLoading) {
    return <LoadingState message="Loading investments..." />;
  }

  if (!investments || investments.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No investments yet"
        description="Start tracking your investment portfolio"
        action={{ label: 'Add Your First Investment', onClick: onAddFirst }}
        fullPage={fullPageEmptyState}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg bg-card shadow">
      <table className="min-w-full divide-y divide-border">
        <thead className="bg-muted/50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Investment
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Type
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Invested
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Current Value
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Return
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              ROI %
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Purchase Date
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {Array.isArray(investments) &&
            investments.map((investment) => {
              const roi = investment.currentValue - investment.investedAmount;
              const roiPercentage = (roi / investment.investedAmount) * 100;

              return (
                <tr key={investment.id} className="hover:bg-muted/50">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="text-sm font-medium text-foreground">{investment.name}</div>
                    {investment.symbol && (
                      <div className="text-sm text-muted-foreground">{investment.symbol}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm capitalize text-muted-foreground">
                    {investment.type}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-foreground">
                    {symbol()}
                    {Number(investment.investedAmount).toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-foreground">
                    {symbol()}
                    {Number(investment.currentValue).toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`text-sm font-semibold ${
                        roi >= 0 ? 'text-success' : 'text-destructive'
                      }`}
                    >
                      {roi >= 0 ? '+' : ''}
                      {symbol()}
                      {roi.toFixed(2)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`text-sm font-semibold ${
                        roiPercentage >= 0 ? 'text-success' : 'text-destructive'
                      }`}
                    >
                      {roiPercentage >= 0 ? '+' : ''}
                      {roiPercentage.toFixed(2)}%
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-muted-foreground">
                    {format(
                      new Date(investment.purchaseDate ?? investment.investmentDate),
                      'MMM dd, yyyy',
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(investment)}
                      className="mr-1 text-primary hover:text-primary hover:bg-primary/10"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(investment.id)}
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
}
