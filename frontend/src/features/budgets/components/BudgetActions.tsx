import { Check, Loader2 } from 'lucide-react';

interface BudgetActionsProps {
  totalBudget: number;
  symbol: () => string;
  onCancel: () => void;
  onSave: () => void;
  canSave: boolean;
  isSaving: boolean;
  categoryCount: number;
}

export function BudgetActions({
  totalBudget,
  symbol,
  onCancel,
  onSave,
  canSave,
  isSaving,
  categoryCount,
}: BudgetActionsProps) {
  return (
    <div className="sticky bottom-0 bg-card border-t border-border shadow-2xl">
      <div className="max-w-6xl mx-auto px-6 md:px-8 py-6">
        <div className="flex items-center justify-between">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-all"
          >
            Cancel
          </button>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-medium text-muted-foreground mb-1">Total Budget</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-semibold text-foreground font-mono tabular-nums">
                  {symbol()}
                  {totalBudget.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <span className="text-sm text-muted-foreground">
                  {categoryCount} {categoryCount === 1 ? 'category' : 'categories'}
                </span>
              </div>
            </div>

            <button
              onClick={onSave}
              disabled={!canSave || isSaving}
              className="group relative overflow-hidden flex items-center gap-2.5 px-8 py-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed transition-all shadow-card-hover hover:shadow-xl font-semibold text-sm"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Check className="h-5 w-5" />
                  Create Budget
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
