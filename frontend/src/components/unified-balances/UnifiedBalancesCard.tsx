import { useQuery } from '@tanstack/react-query';
import { groupsApi, lendBorrowApi } from '@services/api';
import { Users, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function UnifiedBalancesCard() {
  const navigate = useNavigate();
  const { formatLocale } = useCurrency();

  const { data: unifiedBalances } = useQuery({
    queryKey: ['unified-balances'],
    queryFn: groupsApi.getUnifiedBalances,
  });

  const { data: lendBorrowSummary } = useQuery({
    queryKey: ['lend-borrow-summary'],
    queryFn: lendBorrowApi.getSummary,
  });

  const groupsData = (unifiedBalances as any)?.summary || {
    totalOwed: 0,
    totalOwing: 0,
    netPosition: 0,
  };
  const lendBorrowData = lendBorrowSummary || { totalOwed: 0, totalOwing: 0 };

  // Combined totals
  const totalOwed = Number(groupsData.totalOwed || 0) + Number(lendBorrowData.totalOwed || 0);
  const totalOwing = Number(groupsData.totalOwing || 0) + Number(lendBorrowData.totalOwing || 0);
  const netPosition = totalOwed - totalOwing;

  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-muted-foreground">Shared Finance Overview</h3>
        <Users className="h-5 w-5 text-muted-foreground" />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg bg-success/10 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-success" />
            <span className="text-sm font-medium text-success">You're Owed</span>
          </div>
          <p className="text-2xl font-bold text-success">{formatLocale(totalOwed)}</p>
        </div>

        <div className="rounded-lg bg-destructive/10 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="h-4 w-4 text-destructive" />
            <span className="text-sm font-medium text-destructive">You Owe</span>
          </div>
          <p className="text-2xl font-bold text-destructive">{formatLocale(totalOwing)}</p>
        </div>

        <div className={`rounded-lg p-4 ${netPosition >= 0 ? 'bg-primary/10' : 'bg-warning/10'}`}>
          <div className="flex items-center gap-2 mb-2">
            <DollarSign
              className={`h-4 w-4 ${netPosition >= 0 ? 'text-primary' : 'text-warning'}`}
            />
            <span
              className={`text-sm font-medium ${netPosition >= 0 ? 'text-primary' : 'text-warning'}`}
            >
              Net Position
            </span>
          </div>
          <p
            className={`text-2xl font-bold ${netPosition >= 0 ? 'text-primary' : 'text-warning'}`}
          >
            {formatLocale(Math.abs(netPosition))}
          </p>
        </div>
      </div>

      {/* Breakdown by Source */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-muted-foreground">Breakdown</h4>

        <div
          className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-muted/10 cursor-pointer transition-colors"
          onClick={() => navigate('/groups')}
        >
          <div>
            <p className="text-sm font-medium text-muted-foreground">Shared Expense Groups</p>
            <p className="text-xs text-muted-foreground">
              {(unifiedBalances as any)?.groups?.length || 0} active groups
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-success">
              +{formatLocale(groupsData.totalOwed || 0)}
            </p>
            <p className="text-sm font-semibold text-destructive">
              -{formatLocale(groupsData.totalOwing || 0)}
            </p>
          </div>
        </div>

        <div
          className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-muted/10 cursor-pointer transition-colors"
          onClick={() => navigate('/lend-borrow')}
        >
          <div>
            <p className="text-sm font-medium text-muted-foreground">Lend & Borrow</p>
            <p className="text-xs text-muted-foreground">Individual debt tracking</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-success">
              +{formatLocale(lendBorrowData.totalOwed || 0)}
            </p>
            <p className="text-sm font-semibold text-destructive">
              -{formatLocale(lendBorrowData.totalOwing || 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-4 flex gap-2">
        <Button
          onClick={() => navigate('/lend-borrow/new')}
          variant="outline"
          size="sm"
          className="flex-1"
        >
          Add Lend/Borrow
        </Button>
        <Button
          onClick={() => navigate('/groups/new')}
          variant="default"
          size="sm"
          className="flex-1"
        >
          Create Group
        </Button>
      </div>
    </div>
  );
}
