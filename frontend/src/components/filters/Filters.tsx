import { Button, selectClassName } from '@/design-system';
import { DatePicker } from '@/components/ui/date-picker';
import { FormInput } from '@/components/ui/form-input';
import type { FilterConfig, FiltersProps } from '@/types/common.types';

// Re-export for backwards compatibility
export type { FilterConfig, FilterType, FilterOption, FiltersProps } from '@/types/common.types';

export function Filters({ filters, values, onChange, onClear, className = '' }: FiltersProps) {
  const renderFilter = (filter: FilterConfig) => {
    const value = values[filter.key];

    switch (filter.type) {
      case 'text':
        return (
          <FormInput
            id={filter.key}
            type="text"
            value={(value as string) || ''}
            onChange={(e) => onChange(filter.key, e.target.value || undefined)}
            placeholder={filter.placeholder}
          />
        );

      case 'select':
        return (
          <select
            aria-label={filter.label}
            value={(value as string) || ''}
            onChange={(e) => onChange(filter.key, e.target.value || undefined)}
            className={selectClassName({ className: 'block w-full' })}
          >
            <option value="" className="bg-input-background text-input-foreground">
              {filter.placeholder || 'All'}
            </option>
            {filter.options?.map((option) => (
              <option
                key={option.value}
                value={option.value}
                className="bg-input-background text-input-foreground"
              >
                {option.label}
              </option>
            ))}
          </select>
        );

      case 'date':
        return (
          <DatePicker
            value={(value as string) || ''}
            onChange={(v) => onChange(filter.key, v || undefined)}
            className="w-full"
            aria-label={filter.label}
          />
        );

      case 'number':
        return (
          <FormInput
            id={filter.key}
            type="number"
            value={(value as string) || ''}
            onChange={(e) => onChange(filter.key, e.target.value || undefined)}
            placeholder={filter.placeholder}
            min={filter.min}
            max={filter.max}
            step={filter.step}
          />
        );

      case 'dateRange':
        return (
          <div className="grid grid-cols-2 gap-2">
            <DatePicker
              value={(value as any)?.start || ''}
              onChange={(start) =>
                onChange(filter.key, { ...(value as any), start: start || undefined })
              }
              className="w-full"
              aria-label={`${filter.label} start`}
            />
            <DatePicker
              value={(value as any)?.end || ''}
              onChange={(end) => onChange(filter.key, { ...(value as any), end: end || undefined })}
              className="w-full"
              aria-label={`${filter.label} end`}
            />
          </div>
        );

      case 'numberRange':
        return (
          <div className="grid grid-cols-2 gap-2">
            <FormInput
              id={`${filter.key}-min`}
              type="number"
              value={(value as any)?.min || ''}
              onChange={(e) =>
                onChange(filter.key, { ...(value as any), min: e.target.value || undefined })
              }
              placeholder="Min"
              step={filter.step}
              containerClassName="space-y-1"
            />
            <FormInput
              id={`${filter.key}-max`}
              type="number"
              value={(value as any)?.max || ''}
              onChange={(e) =>
                onChange(filter.key, { ...(value as any), max: e.target.value || undefined })
              }
              placeholder="Max"
              step={filter.step}
              containerClassName="space-y-1"
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {filters.map((filter) => (
        <div key={filter.key} className={filter.className}>
          <label className="mb-1.5 block text-sm font-medium text-foreground">
            {filter.icon && <span className="mr-2">{filter.icon}</span>}
            {filter.label}
          </label>
          {renderFilter(filter)}
        </div>
      ))}
      {onClear && (
        <Button type="button" onClick={onClear} variant="link" size="sm">
          Clear all filters
        </Button>
      )}
    </div>
  );
}
