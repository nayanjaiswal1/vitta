import { Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
    <div className="sticky bottom-0 bg-background/80 backdrop-blur-xl border-t border-border/50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] z-50">
      <div className="max-w-6xl mx-auto px-6 md:px-8 py-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>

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

            <Button
              onClick={onSave}
              disabled={!canSave || isSaving}
              className="group relative overflow-hidden flex items-center justify-center gap-2.5 px-8 py-4 bg-gradient-to-r from-primary to-indigo-600 text-white rounded-xl hover:from-primary/90 hover:to-indigo-600/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 font-semibold text-base min-w-[200px]"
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
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
