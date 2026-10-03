import {
  TRANSACTION_DATE_PRESETS,
  getTransactionDateRange,
  type TransactionDatePreset,
} from '@/config/datePresets.config';
import { Button, Label } from '@/design-system';
import { DatePicker } from '@/components/ui/date-picker';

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
        <div className="space-y-2">
          <Label>From</Label>
          <DatePicker
            value={startDate || ''}
            onChange={(value) => onDateChange(value, endDate)}
            className="w-full"
            aria-label="From"
          />
        </div>

        <div className="space-y-2">
          <Label>To</Label>
          <DatePicker
            value={endDate || ''}
            onChange={(value) => onDateChange(startDate, value)}
            className="w-full"
            aria-label="To"
          />
        </div>
      </div>
    </div>
  );
}
