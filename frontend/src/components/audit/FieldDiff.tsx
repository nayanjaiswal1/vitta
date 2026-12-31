import React from 'react';
import { format } from 'date-fns';
import { formatCurrencyWithPreference } from '@/stores/preferencesStore';
import { HStack } from '@/components/ui/Stack';
import { FieldDiffProps } from '@/types/admin.types';

export const FieldDiff: React.FC<FieldDiffProps> = ({ fieldName, before, after, type }) => {
  // Auto-detect type if not provided
  const detectedType = type || detectType(before, after);

  // Format field name (convert camelCase to Title Case)
  const formattedFieldName = fieldName
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();

  const renderValue = (value: unknown, isOld: boolean = false) => {
    if (value === null || value === undefined) {
      return <span className="text-muted-foreground italic">None</span>;
    }

    switch (detectedType) {
      case 'number':
        return renderNumberValue(value as number, isOld);
      case 'date':
        return renderDateValue(value);
      case 'object':
        return renderObjectValue(value);
      case 'array':
        return renderArrayValue(value);
      default:
        return renderTextValue(value, isOld);
    }
  };

  const renderTextValue = (value: unknown, isOld: boolean) => {
    return (
      <span className={isOld ? 'line-through text-destructive' : 'text-success font-medium'}>
        {diffText(value)}
      </span>
    );
  };

  const renderNumberValue = (value: number, isOld: boolean) => {
    const difference = !isOld && before ? value - (before as number) : 0;
    const isIncrease = difference > 0;
    const isDecrease = difference < 0;

    // Check if this is a currency field based on field name
    const currencyFields = [
      'amount',
      'price',
      'cost',
      'balance',
      'total',
      'spent',
      'income',
      'expense',
      'savings',
      'invested',
      'value',
      'payment',
      'deposit',
      'withdrawal',
    ];
    const isCurrency = currencyFields.some((field) => fieldName.toLowerCase().includes(field));

    return (
      <span
        className={`font-medium ${
          isOld
            ? 'text-destructive line-through'
            : isIncrease
              ? 'text-success'
              : isDecrease
                ? 'text-destructive'
                : 'text-primary'
        }`}
      >
        {typeof value === 'number'
          ? isCurrency
            ? formatCurrencyWithPreference(value)
            : value
          : value}
      </span>
    );
  };

  const renderDateValue = (value: unknown) => {
    try {
      const date = typeof value === 'string' ? new Date(value) : (value as Date);
      return <span className="text-primary font-medium">{format(date, 'MMM dd, yyyy')}</span>;
    } catch {
      return <span>{String(value)}</span>;
    }
  };

  const renderObjectValue = (value: unknown) => {
    if (typeof value === 'object' && value !== null && 'name' in value) {
      return <span className="text-primary font-medium">{(value as { name: string }).name}</span>;
    }
    return <span className="text-primary font-medium">{JSON.stringify(value)}</span>;
  };

  const renderArrayValue = (value: unknown) => {
    const arr = value as unknown[];
    if (arr.length === 0) {
      return <span className="text-muted-foreground italic">None</span>;
    }
    return (
      <span className="text-primary font-medium">
        {arr
          .map((item) =>
            typeof item === 'object' && item !== null && 'name' in item ? (item as any).name : item,
          )
          .join(', ')}
      </span>
    );
  };

  const renderArrayDiff = () => {
    const beforeArray = Array.isArray(before) ? before : [];
    const afterArray = Array.isArray(after) ? after : [];

    const beforeNames = beforeArray.map((item) => (typeof item === 'object' ? item.name : item));
    const afterNames = afterArray.map((item) => (typeof item === 'object' ? item.name : item));

    const added = afterNames.filter((name) => !beforeNames.includes(name));
    const removed = beforeNames.filter((name) => !afterNames.includes(name));

    if (added.length === 0 && removed.length === 0) {
      return null;
    }

    return (
      <div className="space-y-1">
        {removed.length > 0 && (
          <HStack gap="sm" align="center" className="flex-wrap">
            <span className="text-destructive text-sm">Removed:</span>
            {removed.map((name, index) => (
              <span key={index} className="text-destructive line-through text-sm">
                {name}
                {index < removed.length - 1 && ','}
              </span>
            ))}
          </HStack>
        )}
        {added.length > 0 && (
          <HStack gap="sm" align="center" className="flex-wrap">
            <span className="text-success text-sm">Added:</span>
            {added.map((name, index) => (
              <span key={index} className="text-success font-medium text-sm">
                {name}
                {index < added.length - 1 && ','}
              </span>
            ))}
          </HStack>
        )}
      </div>
    );
  };

  // Check if values are the same
  if (JSON.stringify(before) === JSON.stringify(after)) {
    return null;
  }

  return (
    <HStack gap="sm" align="start" className="py-2 border-b border-border last:border-b-0">
      <span className="text-muted-foreground font-medium min-w-[120px]">{formattedFieldName}:</span>
      <div className="flex-1">
        {detectedType === 'array' && before && after ? (
          renderArrayDiff()
        ) : (
          <HStack gap="sm" align="center" className="flex-wrap">
            {before !== null && before !== undefined && (
              <>
                {renderValue(before, true)}
                <span className="text-muted-foreground">→</span>
              </>
            )}
            {renderValue(after, false)}
          </HStack>
        )}
      </div>
    </HStack>
  );
};

/** Readable text for a logged value; objects show their name (e.g. a category) or JSON. */
export function diffText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    return 'name' in value ? String((value as { name: unknown }).name) : JSON.stringify(value);
  }
  return String(value);
}

// Helper function to detect type
function detectType(
  before: unknown,
  after: unknown,
): 'text' | 'number' | 'date' | 'object' | 'array' {
  const value = after !== null && after !== undefined ? after : before;

  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'object' && value !== null) {
    // Check if it's a date
    if (value instanceof Date || (typeof value === 'string' && !isNaN(Date.parse(value)))) {
      return 'date';
    }
    return 'object';
  }
  // Check if string is a date
  if (typeof value === 'string' && !isNaN(Date.parse(value)) && value.includes('-')) {
    return 'date';
  }
  return 'text';
}

export default FieldDiff;
