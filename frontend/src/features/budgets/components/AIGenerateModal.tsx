import { X, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AIGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  monthlyIncome: number;
  onIncomeChange: (income: number) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  symbol: () => string;
}

export function AIGenerateModal({
  isOpen,
  onClose,
  monthlyIncome,
  onIncomeChange,
  onGenerate,
  isGenerating,
  symbol,
}: AIGenerateModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        onClick={onClose}
        role="presentation"
      ></div>

      <div className="relative bg-card rounded-2xl shadow-2xl max-w-lg w-full p-8 animate-in fade-in zoom-in duration-300">
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-6 right-6 text-muted-foreground hover:text-foreground"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </Button>

        <div className="mb-8">
          <div className="relative w-16 h-16 mb-5">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-primary/20 rounded-2xl blur-xl"></div>
            <div className="relative w-full h-full bg-gradient-to-br from-accent/20 to-primary/10 rounded-2xl flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-accent" />
            </div>
          </div>

          <h2 className="text-3xl font-bold text-foreground mb-2">AI Budget Generator</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Enter your monthly income and we'll create a balanced budget following the 50/30/20 rule
          </p>
        </div>

        <div className="space-y-6">
          <div>
            <label
              htmlFor="monthly-income"
              className="block text-sm font-semibold text-foreground mb-3"
            >
              Monthly Income
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-xl font-medium">
                {symbol()}
              </span>
              <input
                id="monthly-income"
                type="number"
                value={monthlyIncome || ''}
                onChange={(e) => onIncomeChange(parseFloat(e.target.value) || 0)}
                placeholder="5,000"
                min="0"
                step="100"
                autoFocus
                aria-label="Monthly income amount"
                className="w-full pl-12 pr-4 py-4 bg-background border-2 border-input rounded-lg text-2xl font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all font-mono tabular-nums"
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              We'll allocate 50% for needs, 30% for wants, and 20% for savings
            </p>
          </div>

          <Button
            onClick={onGenerate}
            disabled={isGenerating || monthlyIncome <= 0}
            size="sm"
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:shadow-xl hover:shadow-purple-500/40 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed disabled:shadow-none transition-all duration-300 font-semibold"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating your budget...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                Generate Budget
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
