import { useState, useCallback, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calculator,
  Loader2,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
} from 'lucide-react';
import {
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
  Card,
  QueryBoundary,
} from '@/design-system';
import { useSetPageTitle } from '@/contexts/PageTitleContext';
import { useCurrency } from '@/hooks/useCurrency';
import { PageTitle } from '@/components/ui/PageTitle';
import {
  useBalanceMatrix,
  useUpsertSnapshot,
  useCalculateSnapshots,
} from '../hooks/useBalanceSnapshots';
import { CreateTransactionsFromDiffModal } from '../components/CreateTransactionsFromDiffModal';

interface DiffInfo {
  accountId: string;
  accountName: string;
  date: string;
  difference: number;
  previousBalance: number;
  newBalance: number;
}

interface EditingCell {
  accountId: string;
  date: string;
}

export default function BalanceTrackerPage() {
  useSetPageTitle('Balance Tracker');
  const { format: formatCurrency } = useCurrency();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editValue, setEditValue] = useState('');
  const [diffs, setDiffs] = useState<Record<string, DiffInfo>>({});
  const [modalDiff, setModalDiff] = useState<DiffInfo | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: matrix, isLoading, isFetching, isError, refetch } = useBalanceMatrix(year, month);
  const upsertMutation = useUpsertSnapshot();
  const calculateMutation = useCalculateSnapshots();

  const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const getSnapshotBalance = useCallback(
    (accountId: string, date: string): number | null => {
      if (!matrix?.snapshots) return null;
      const snap = matrix.snapshots[accountId]?.[date];
      return snap ? Number(snap.balance) : null;
    },
    [matrix],
  );

  const getDayTotal = useCallback(
    (date: string): number | null => {
      if (!matrix?.accounts) return null;
      let total = 0;
      let hasAny = false;
      for (const account of matrix.accounts) {
        const bal = getSnapshotBalance(account.id, date);
        if (bal !== null) {
          total += bal;
          hasAny = true;
        }
      }
      return hasAny ? total : null;
    },
    [matrix, getSnapshotBalance],
  );

  const startEditing = (accountId: string, date: string) => {
    const existing = getSnapshotBalance(accountId, date);
    setEditingCell({ accountId, date });
    setEditValue(existing !== null ? String(existing) : '');
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const cancelEditing = () => {
    setEditingCell(null);
    setEditValue('');
  };

  const saveCell = async () => {
    if (!editingCell) return;
    const balance = parseFloat(editValue);
    if (isNaN(balance)) {
      cancelEditing();
      return;
    }

    const result = await upsertMutation.mutateAsync({
      accountId: editingCell.accountId,
      date: editingCell.date,
      balance,
    });

    if (result?.difference !== null && result?.difference !== 0) {
      const account = matrix?.accounts?.find((a: { id: string }) => a.id === editingCell.accountId);
      const key = `${editingCell.accountId}-${editingCell.date}`;
      setDiffs((prev) => ({
        ...prev,
        [key]: {
          accountId: editingCell.accountId,
          accountName: account?.name || 'Unknown',
          date: editingCell.date,
          difference: result.difference,
          previousBalance: result.previousBalance,
          newBalance: balance,
        },
      }));
    }

    cancelEditing();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveCell();
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  };

  const formatDay = (dateStr: string) => {
    return new Date(dateStr + 'T00:00:00').getDate();
  };

  const getDayOfWeek = (dateStr: string) => {
    return new Date(dateStr + 'T00:00:00').toLocaleString('default', { weekday: 'short' });
  };

  const isToday = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0];
    return dateStr === today;
  };

  useEffect(() => {
    setDiffs({});
  }, [year, month]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageTitle
        title="Balance Tracker"
        description="Track daily account balances and create transactions from differences"
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous month"
                onClick={prevMonth}
                className="h-7 w-7"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="font-medium text-sm min-w-[120px] text-center">
                {monthName} {year}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next month"
                onClick={nextMonth}
                className="h-7 w-7"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => calculateMutation.mutate({ year, month })}
              disabled={calculateMutation.isPending}
            >
              {calculateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Calculator className="h-4 w-4 mr-2" />
              )}
              Auto-Fill
            </Button>
          </div>
        }
      />

      {/* Table */}
      <Card variant="default" className="overflow-hidden">
        <QueryBoundary
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          data={matrix}
          onRetry={refetch}
          isEmpty={(m) => !m?.accounts?.length}
          errorTitle="Failed to load balances"
          empty={{
            title: 'No accounts found',
            description: 'Create an account to start tracking balances',
          }}
        >
          <div className="overflow-x-auto">
            <Table compact className="w-full text-sm">
              <TableHeader>
                <TableRow className="border-b border-border bg-muted/50">
                  <TableHead className="text-left py-3 px-4 font-medium text-muted-foreground sticky left-0 bg-muted/50 z-10 min-w-[80px]">
                    Date
                  </TableHead>
                  {matrix.accounts.map((account: any) => (
                    <TableHead
                      key={account.id}
                      className="text-right py-3 px-4 font-medium text-muted-foreground min-w-[140px]"
                    >
                      <div className="flex items-center justify-end gap-2">
                        {account.icon && <span>{account.icon}</span>}
                        <span>{account.name}</span>
                      </div>
                    </TableHead>
                  ))}
                  <TableHead className="text-right py-3 px-4 font-medium text-muted-foreground min-w-[140px]">
                    Total
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {matrix.dates.map((date: string) => {
                  const dayTotal = getDayTotal(date);
                  return (
                    <TableRow
                      key={date}
                      className={`border-b border-border/50 hover:bg-muted/30 transition-colors ${
                        isToday(date) ? 'bg-primary/5' : ''
                      }`}
                    >
                      <TableCell className="py-2 px-4 sticky left-0 bg-card z-10">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium">
                            {String(formatDay(date)).padStart(2, '0')}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {getDayOfWeek(date)}
                          </span>
                          {isToday(date) && (
                            <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-medium">
                              Today
                            </span>
                          )}
                        </div>
                      </TableCell>
                      {matrix.accounts.map((account: any) => {
                        const balance = getSnapshotBalance(account.id, date);
                        const isEditing =
                          editingCell?.accountId === account.id && editingCell?.date === date;
                        const diffKey = `${account.id}-${date}`;
                        const diff = diffs[diffKey];

                        return (
                          <TableCell key={account.id} className="py-2 px-4 text-right">
                            {isEditing ? (
                              <Input
                                aria-label={`Balance for ${account.name}`}
                                ref={inputRef}
                                type="number"
                                step="0.01"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={saveCell}
                                onKeyDown={handleKeyDown}
                                inputSize="sm"
                                className="text-right font-mono border-primary"
                              />
                            ) : (
                              <div className="space-y-1">
                                <button
                                  onClick={() => startEditing(account.id, date)}
                                  className={`w-full text-right font-mono text-sm px-2 py-1 rounded cursor-pointer transition-colors ${
                                    balance !== null
                                      ? 'hover:bg-muted'
                                      : 'text-muted-foreground hover:bg-muted hover:text-muted-foreground'
                                  }`}
                                >
                                  {balance !== null ? formatCurrency(balance) : '-'}
                                </button>
                                {diff && (
                                  <div className="space-y-0.5">
                                    <div
                                      className={`flex items-center justify-end gap-1 text-xs font-medium ${
                                        diff.difference < 0 ? 'text-destructive' : 'text-success'
                                      }`}
                                    >
                                      {diff.difference < 0 ? (
                                        <ArrowDownRight className="h-3 w-3" />
                                      ) : (
                                        <ArrowUpRight className="h-3 w-3" />
                                      )}
                                      {formatCurrency(Math.abs(diff.difference))}
                                    </div>
                                    <Button
                                      variant="ghost"
                                      onClick={() => setModalDiff(diff)}
                                      className="flex items-center justify-end gap-0.5 text-xs text-primary hover:text-primary/80 font-medium w-full h-auto py-0"
                                    >
                                      <Plus className="h-3 w-3" />
                                      Create Transactions
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}
                          </TableCell>
                        );
                      })}
                      <TableCell className="py-2 px-4 text-right">
                        <span className="font-mono text-sm font-medium">
                          {dayTotal !== null ? formatCurrency(dayTotal) : '-'}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </QueryBoundary>
      </Card>

      {/* Transaction creation modal */}
      {modalDiff && (
        <CreateTransactionsFromDiffModal
          isOpen={!!modalDiff}
          onClose={() => setModalDiff(null)}
          accountId={modalDiff.accountId}
          accountName={modalDiff.accountName}
          date={modalDiff.date}
          difference={modalDiff.difference}
        />
      )}
    </div>
  );
}
