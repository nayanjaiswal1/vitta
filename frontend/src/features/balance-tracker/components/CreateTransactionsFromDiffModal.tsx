import { useState, useMemo } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { X, Plus, Trash2, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/design-system';
import { transactionsApi, categoriesApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { toast } from 'react-hot-toast';
import { extractArrayData } from '@/utils/response';

interface TransactionRow {
  id: string;
  categoryId: string;
  amount: string;
  description: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  accountId: string;
  accountName: string;
  date: string;
  difference: number; // negative = spent, positive = received
}

export function CreateTransactionsFromDiffModal({
  isOpen,
  onClose,
  accountId,
  accountName,
  date,
  difference,
}: Props) {
  const { format: formatCurrency } = useCurrency();
  const queryClient = useQueryClient();
  const absDiff = Math.abs(difference);
  const isExpense = difference < 0;
  const type = isExpense ? 'expense' : 'income';

  const [rows, setRows] = useState<TransactionRow[]>([
    { id: crypto.randomUUID(), categoryId: '', amount: String(absDiff), description: '' },
  ]);
  const [isSaving, setIsSaving] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const filteredCategories = useMemo(() => {
    const cats = extractArrayData(categories);
    return cats.filter((c) => c.type === type || c.type === 'both');
  }, [categories, type]);

  const totalAllocated = rows.reduce((sum, row) => {
    const amount = parseFloat(row.amount) || 0;
    return sum + amount;
  }, 0);

  const remaining = absDiff - totalAllocated;
  const isFullyAllocated = Math.abs(remaining) < 0.01;

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        categoryId: '',
        amount: remaining > 0 ? String(Math.round(remaining * 100) / 100) : '',
        description: '',
      },
    ]);
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRow = (id: string, field: keyof TransactionRow, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleSave = async () => {
    // Validate
    const validRows = rows.filter((r) => parseFloat(r.amount) > 0);
    if (validRows.length === 0) {
      toast.error('Add at least one transaction');
      return;
    }

    const missingCategory = validRows.some((r) => !r.categoryId);
    if (missingCategory) {
      toast.error('Select a category for each transaction');
      return;
    }

    setIsSaving(true);
    try {
      for (const row of validRows) {
        await transactionsApi.create({
          type,
          amount: parseFloat(row.amount),
          description:
            row.description || `${isExpense ? 'Expense' : 'Income'} from balance tracking`,
          date,
          accountId,
          categoryId: row.categoryId,
          source: 'manual',
        });
      }

      toast.success(`Created ${validRows.length} transaction${validRows.length > 1 ? 's' : ''}`);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['balance-snapshots'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      onClose();
    } catch {
      toast.error('Failed to create transactions');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const formattedDate = new Date(date + 'T00:00:00').toLocaleDateString('default', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-xl shadow-xl w-full max-w-xl mx-4 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Create Transactions</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Split the balance difference into transactions
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Info bar */}
        <div className="px-6 py-3 bg-muted/50 border-b border-border text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Account</span>
            <span className="font-medium">{accountName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Date</span>
            <span className="font-medium">{formattedDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total to allocate</span>
            <span
              className={`font-mono font-semibold ${
                isExpense ? 'text-destructive' : 'text-success'
              }`}
            >
              {isExpense ? '-' : '+'}
              {formatCurrency(absDiff)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Type</span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                isExpense ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'
              }`}
            >
              {isExpense ? 'Expense' : 'Income'}
            </span>
          </div>
        </div>

        {/* Transaction rows */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {rows.map((row, index) => (
            <div
              key={row.id}
              className="flex gap-2 items-start p-3 bg-muted/30 rounded-lg border border-border/50"
            >
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  {/* Category */}
                  <select
                    value={row.categoryId}
                    onChange={(e) => updateRow(row.id, 'categoryId', e.target.value)}
                    className="flex-1 text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="">Select category...</option>
                    {filteredCategories.map((cat: any) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.icon ? `${cat.icon} ` : ''}
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  {/* Amount */}
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Amount"
                    value={row.amount}
                    onChange={(e) => updateRow(row.id, 'amount', e.target.value)}
                    className="w-28 text-right font-mono text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>

                {/* Description */}
                <input
                  type="text"
                  placeholder="Description (optional)"
                  value={row.description}
                  onChange={(e) => updateRow(row.id, 'description', e.target.value)}
                  className="w-full text-sm bg-background border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              {/* Delete */}
              <button
                onClick={() => removeRow(row.id)}
                disabled={rows.length <= 1}
                className="p-2 text-muted-foreground hover:text-destructive disabled:opacity-30 transition-colors mt-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          <button
            onClick={addRow}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium py-2 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Row
          </button>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border space-y-3">
          {/* Allocation status */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              {isFullyAllocated ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <AlertCircle className="h-4 w-4 text-warning" />
              )}
              <span className="text-muted-foreground">
                Allocated:{' '}
                <span className="font-mono font-medium text-foreground">
                  {formatCurrency(totalAllocated)}
                </span>
                {' / '}
                <span className="font-mono">{formatCurrency(absDiff)}</span>
              </span>
            </div>
            {!isFullyAllocated && (
              <span
                className={`font-mono text-xs ${remaining > 0 ? 'text-warning' : 'text-destructive'}`}
              >
                {remaining > 0
                  ? `${formatCurrency(remaining)} remaining`
                  : `${formatCurrency(Math.abs(remaining))} over`}
              </span>
            )}
          </div>

          {/* Progress bar */}
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isFullyAllocated
                  ? 'bg-success'
                  : totalAllocated > absDiff
                    ? 'bg-destructive'
                    : 'bg-warning'
              }`}
              style={{ width: `${Math.min((totalAllocated / absDiff) * 100, 100)}%` }}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={handleSave}
              disabled={isSaving || rows.every((r) => !parseFloat(r.amount))}
            >
              {isSaving
                ? 'Saving...'
                : `Save ${rows.filter((r) => parseFloat(r.amount) > 0).length} Transaction${rows.filter((r) => parseFloat(r.amount) > 0).length !== 1 ? 's' : ''}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
