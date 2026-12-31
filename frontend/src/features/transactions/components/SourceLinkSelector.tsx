import { formatCurrencyWithPreference } from '@/stores/preferencesStore';
import React from 'react';
import { useWatch, useFormContext } from 'react-hook-form';
import { Label } from '@components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@components/ui/tabs';
import { selectClassName } from '@/design-system';

interface SourceLinkSelectorProps {
  investments: any[];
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
      setValue('sourceType', 'group', { shouldDirty: true });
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
            label: `${inv.name} - ${inv.instrument || ''}`,
          }))
        : [];
    }
    if (category === 'shared_expense') {
      return Array.isArray(sharedExpenses)
        ? sharedExpenses.map((expense: any) => ({
            value: expense.id,
            label:
              expense.description ||
              `Shared Expense - ${formatCurrencyWithPreference(Number(expense.amount))}`,
          }))
        : [];
    }
    return [];
  })();

  // People are one-to-one groups, so one list covers both
  const personGroupOptions = Array.isArray(groups)
    ? groups.map((group: any) => ({
        value: group.id,
        label: group.type === 'one_to_one' ? group.name : `${group.name} (Group)`,
      }))
    : [];

  const handlePersonGroupChange = (id: string) => {
    if (!id) {
      setValue('sourceId', null);
      return;
    }
    setValue('sourceType', 'group', { shouldDirty: true });
    setValue('sourceId', id, { shouldDirty: true });
  };

  const currentPersonGroupValue = sourceId ?? '';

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
              aria-label="Person or group"
              value={currentPersonGroupValue}
              onChange={(e) => handlePersonGroupChange(e.target.value)}
              className={selectClassName({ className: 'w-full' })}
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
              aria-label="Linked record"
              value={sourceId || ''}
              onChange={(e) => setValue('sourceId', e.target.value || null, { shouldDirty: true })}
              className={selectClassName({ className: 'w-full' })}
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
