import { Loader2, Sparkles } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { Button } from '@/design-system';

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
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Budget Generator" size="lg">
      <div className="pt-4">
        <div className="mb-8">
          <div className="relative w-16 h-16 mb-5">
            <div className="absolute inset-0 bg-gradient-to-br from-brand/20 to-primary/20 rounded-card blur-xl"></div>
            <div className="relative w-full h-full bg-gradient-to-br from-brand/20 to-primary/10 rounded-card flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-brand" />
            </div>
          </div>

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
            className="h-11 w-full inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground shadow-button transition-colors hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50"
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
    </Modal>
  );
}
