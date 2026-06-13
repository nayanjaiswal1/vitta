import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CategoryRowProps {
  index: number;
  categoryName: string;
  amount: number;
  reasoning?: string;
  symbol: () => string;
  onAmountChange: (amount: number) => void;
  onRemove: () => void;
}

export function CategoryRow({
  index,
  categoryName,
  amount,
  reasoning,
  symbol,
  onAmountChange,
  onRemove,
}: CategoryRowProps) {
  return (
    <div className="group flex items-center gap-3 p-6 hover:bg-muted/50 transition-all duration-200">
      <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-muted border border-border text-muted-foreground text-sm font-semibold">
        {index}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{categoryName}</p>
        {reasoning && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{reasoning}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">
            {symbol()}
          </span>
          <input
            type="number"
            value={amount || ''}
            onChange={(e) => onAmountChange(parseFloat(e.target.value) || 0)}
            placeholder="0.00"
            min="0"
            step="0.01"
            aria-label={`Budget amount for ${categoryName}`}
            className="w-44 pl-10 pr-4 py-3 bg-background border border-input rounded-xl text-right text-base font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent transition-all shadow-sm focus:shadow-md font-mono tabular-nums"
          />
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={onRemove}
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-100 group-hover:opacity-100 focus-visible:opacity-100"
          aria-label={`Remove ${categoryName}`}
        >
          <X className="h-4 w-4 stroke-[2.5]" />
        </Button>
      </div>
    </div>
  );
}
