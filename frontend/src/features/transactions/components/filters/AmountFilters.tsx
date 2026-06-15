import { FormInput } from '@/components/ui/form-input';

interface AmountFiltersProps {
  minAmount?: string;
  maxAmount?: string;
  onAmountChange: (minAmount?: string, maxAmount?: string) => void;
}

export function AmountFilters({ minAmount, maxAmount, onAmountChange }: AmountFiltersProps) {
  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-foreground">Amount Range</label>
      <div className="grid grid-cols-2 gap-4">
        <FormInput
          id="minAmount"
          label="Min"
          type="number"
          value={minAmount || ''}
          onChange={(e) => onAmountChange(e.target.value, maxAmount)}
          placeholder="0.00"
          step="0.01"
        />

        <FormInput
          id="maxAmount"
          label="Max"
          type="number"
          value={maxAmount || ''}
          onChange={(e) => onAmountChange(minAmount, e.target.value)}
          placeholder="0.00"
          step="0.01"
        />
      </div>
    </div>
  );
}
