import {
  TRANSACTION_DATE_PRESETS,
  getTransactionDateRange,
  type TransactionDatePreset,
} from '@/config/datePresets.config';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';

interface DateFiltersProps {
  startDate?: string;
  endDate?: string;
  onDateChange: (startDate?: string, endDate?: string) => void;
}

export function DateFilters({ startDate, endDate, onDateChange }: DateFiltersProps) {
  const handlePresetClick = (preset: TransactionDatePreset) => {
    const { startDate: start, endDate: end } = getTransactionDateRange(preset);
    onDateChange(start, end);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground">Date Range</label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {TRANSACTION_DATE_PRESETS.map((preset) => (
            <Button
              key={preset.value}
              type="button"
              onClick={() => handlePresetClick(preset.value)}
              variant="outline"
              size="sm"
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <FormInput
          id="startDate"
          label="From"
          type="date"
          value={startDate || ''}
          onChange={(e) => onDateChange(e.target.value, endDate)}
        />

        <FormInput
          id="endDate"
          label="To"
          type="date"
          value={endDate || ''}
          onChange={(e) => onDateChange(startDate, e.target.value)}
        />
      </div>
    </div>
  );
}
