import React from 'react';
import { useWatch, useFormContext } from 'react-hook-form';
import { Label } from '@components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@components/ui/tabs';

interface SourceLinkSelectorProps {
  investments: any[];
  lendBorrowRecords: any[];
  groups: any[];
  sharedExpenses: any[];
}

// 'lend_borrow' and 'group' both mean "linked to a person/group" from the user's
// point of view, so they share one tab and one merged pick-list.
type SourceCategory = 'manual' | 'investment' | 'shared_expense' | 'person_group' | 'recurring';

const CATEGORY_TABS: { value: SourceCategory; label: string }[] = [
  { value: 'manual', label: 'None' },
  { value: 'investment', label: 'Investment' },
  { value: 'shared_expense', label: 'Shared Expense' },
  { value: 'person_group', label: 'Person / Group' },
  { value: 'recurring', label: 'Recurring' },
];

function toCategory(sourceType?: string): SourceCategory {
  if (sourceType === 'lend_borrow' || sourceType === 'group') return 'person_group';
  if (
    sourceType === 'investment' ||
    sourceType === 'shared_expense' ||
    sourceType === 'recurring'
  ) {
    return sourceType;
  }
  return 'manual';
}

export function SourceLinkSelector({
  investments,
  lendBorrowRecords,
  groups,
  sharedExpenses,
}: SourceLinkSelectorProps) {
  const { setValue } = useFormContext();
  const sourceType = useWatch({ name: 'sourceType' });
  const sourceId = useWatch({ name: 'sourceId' });
  const category = toCategory(sourceType);

  const handleCategoryChange = (next: SourceCategory) => {
    setValue('sourceId', null);
    if (next === 'person_group') {
      // Keep whichever of the two it already was; default to lend_borrow
      setValue('sourceType', sourceType === 'group' ? 'group' : 'lend_borrow', {
        shouldDirty: true,
      });
    } else {
      setValue('sourceType', next, { shouldDirty: true });
    }
  };

  // Simple single-source-type lists (investment, shared_expense)
  const simpleOptions = (() => {
    if (category === 'investment') {
      return Array.isArray(investments)
        ? investments.map((inv: any) => ({
            value: inv.id,
            label: `${inv.name} - ${inv.type || ''}`,
          }))
        : [];
    }
    if (category === 'shared_expense') {
      return Array.isArray(sharedExpenses)
        ? sharedExpenses.map((expense: any) => ({
            value: expense.id,
            label: expense.description || `Shared Expense - $${expense.amount}`,
          }))
        : [];
    }
    return [];
  })();

  // Merged person + group list, prefixed so we can tell them apart on selection
  const personGroupOptions = [
    ...(Array.isArray(lendBorrowRecords)
      ? lendBorrowRecords.map((record: any) => ({
          value: `lend:${record.id}`,
          label: `${record.personName} - ${record.type === 'lend' ? 'Lending' : 'Borrowing'} $${record.amount}`,
        }))
      : []),
    ...(Array.isArray(groups)
      ? groups.map((group: any) => ({ value: `group:${group.id}`, label: `${group.name} (Group)` }))
      : []),
  ];

  const handlePersonGroupChange = (value: string) => {
    if (!value) {
      setValue('sourceId', null);
      return;
    }
    const [kind, id] = value.split(':');
    setValue('sourceType', kind === 'group' ? 'group' : 'lend_borrow', { shouldDirty: true });
    setValue('sourceId', id, { shouldDirty: true });
  };

  const currentPersonGroupValue = sourceId
    ? `${sourceType === 'group' ? 'group' : 'lend'}:${sourceId}`
    : '';

  return (
    <div className="space-y-3">
      <Label>Link to Source</Label>
      <Tabs value={category} onValueChange={(v) => handleCategoryChange(v as SourceCategory)}>
        <TabsList className="w-full flex-wrap h-auto">
          {CATEGORY_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="flex-1">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {category === 'person_group' && (
        <div className="space-y-2">
          {personGroupOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No people or groups found. Please create one first.
            </p>
          ) : (
            <select
              value={currentPersonGroupValue}
              onChange={(e) => handlePersonGroupChange(e.target.value)}
              className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary/20 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">Select a person or group...</option>
              {personGroupOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {(category === 'investment' || category === 'shared_expense') && (
        <div className="space-y-2">
          {simpleOptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No {category.replace('_', ' ')} records found. Please create one first.
            </p>
          ) : (
            <select
              value={sourceId || ''}
              onChange={(e) => setValue('sourceId', e.target.value || null, { shouldDirty: true })}
              className="w-full rounded-md border border-border px-3 py-2 text-sm focus:border-primary/20 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">Select from list...</option>
              {simpleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {category === 'recurring' && (
        <p className="text-sm text-muted-foreground">
          No recurring records found. Please create one first.
        </p>
      )}
    </div>
  );
}
