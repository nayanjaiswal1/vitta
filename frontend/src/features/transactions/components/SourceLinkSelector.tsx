import React from 'react';
import { useWatch, useFormContext } from 'react-hook-form';
import { Label } from '@components/ui/label';

interface SourceLinkSelectorProps {
  investments: any[];
  lendBorrowRecords: any[];
  groups: any[];
  sharedExpenses: any[];
}

export function SourceLinkSelector({
  investments,
  lendBorrowRecords,
  groups,
  sharedExpenses,
}: SourceLinkSelectorProps) {
  const { register, setValue } = useFormContext();
  const sourceType = useWatch({ name: 'sourceType' });

  // Get options based on source type
  const getSourceOptions = () => {
    switch (sourceType) {
      case 'investment':
        return Array.isArray(investments)
          ? investments.map((inv: any) => ({
              value: inv.id,
              label: `${inv.name} - ${inv.type || ''}`,
            }))
          : [];
      case 'lend_borrow':
        return Array.isArray(lendBorrowRecords)
          ? lendBorrowRecords.map((record: any) => ({
              value: record.id,
              label: `${record.personName} - ${record.type === 'lend' ? 'Lending' : 'Borrowing'} $${record.amount}`,
            }))
          : [];
      case 'group':
        return Array.isArray(groups)
          ? groups.map((group: any) => ({
              value: group.id,
              label: group.name,
            }))
          : [];
      case 'shared_expense':
        return Array.isArray(sharedExpenses)
          ? sharedExpenses.map((expense: any) => ({
              value: expense.id,
              label: expense.description || `Shared Expense - $${expense.amount}`,
            }))
          : [];
      default:
        return [];
    }
  };

  const options = getSourceOptions();

  // Reset sourceId when sourceType changes
  React.useEffect(() => {
    if (sourceType === 'manual' || !sourceType) {
      setValue('sourceId', null);
    }
  }, [sourceType, setValue]);

  // Don't show selector for manual transactions
  if (!sourceType || sourceType === 'manual') {
    return null;
  }

  if (options.length === 0) {
    return (
      <div className="space-y-2">
        <Label htmlFor="sourceId">Link To</Label>
        <p className="text-sm text-muted-foreground">
          No {sourceType.replace('_', ' ')} records found. Please create one first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="sourceId">
        Link To{' '}
        {sourceType === 'investment'
          ? 'Investment'
          : sourceType === 'lend_borrow'
            ? 'Person'
            : sourceType === 'group'
              ? 'Group'
              : 'Shared Expense'}
      </Label>
      <select
        id="sourceId"
        {...register('sourceId')}
        className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary/20 focus:outline-none focus:ring-1 focus:ring-primary"
      >
        <option value="">Select from list...</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <p className="text-xs text-muted-foreground">
        This transaction will be linked to the selected {sourceType.replace('_', ' ')}
      </p>
    </div>
  );
}
