import { Edit, Trash2, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface Investment {
  id: string;
  name: string;
  symbol?: string;
  type: string;
  investedAmount: number;
  currentValue: number;
  purchaseDate: string;
}

interface InvestmentsTableProps {
  investments: Investment[] | undefined;
  isLoading: boolean;
  onEdit: (investment: Investment) => void;
  onDelete: (id: string) => void;
  onAddFirst: () => void;
}

export function InvestmentsTable({
  investments,
  isLoading,
  onEdit,
  onDelete,
  onAddFirst,
}: InvestmentsTableProps) {
  const { symbol } = useCurrency();

  if (isLoading) {
    return (
      <div className="rounded-lg bg-card p-12 text-center shadow">
        <p className="text-muted-foreground">Loading investments...</p>
      </div>
    );
  }

  if (!investments || investments.length === 0) {
    return (
      <div className="rounded-lg bg-card p-12 text-center shadow">
        <TrendingUp className="mx-auto h-12 w-12 text-muted-foreground" />
        <p className="mt-4 text-lg font-medium text-foreground">No investments yet</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Start tracking your investment portfolio
        </p>
        <Button
          onClick={onAddFirst}
          variant="default"
          className="mt-4"
        >
          Add Your First Investment
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg bg-card shadow">
      <table className="min-w-full divide-y divide-gray-200">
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
        <tbody className="divide-y divide-gray-200 bg-card">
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
                    {format(new Date(investment.purchaseDate), 'MMM dd, yyyy')}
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
