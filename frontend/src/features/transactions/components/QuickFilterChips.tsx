import { FilterChip, type FilterChipOption as Option } from '@/components/filters/FilterChip';
import { FILTER_TYPE_OPTIONS } from '@/config/select-options.config';
import {
  TRANSACTION_DATE_PRESETS,
  getTransactionDateRange,
  type TransactionDatePreset,
} from '@/config/datePresets.config';

/** URL filter params changed by a chip; `null` removes the param. */
export type FilterPatch = Record<string, string | null>;

interface QuickFilterChipsProps {
  filters: Record<string, string | undefined>;
  accounts: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  onChange: (patch: FilterPatch) => void;
}

/** One-tap dropdown chips for the most-used transaction filters (type, account, category, date). */
export function QuickFilterChips({
  filters,
  accounts,
  categories,
  onChange,
}: QuickFilterChipsProps) {
  /** Multi-select chip: the URL param holds the picked values, comma-separated. */
  const multi = (key: string, label: string, options: Option[], legacyKey?: string) => {
    const picked = (filters[key] ?? (legacyKey && filters[legacyKey]) ?? '')
      .split(',')
      .filter(Boolean);
    const selected = picked.length
      ? picked.length === 1
        ? options.find((o) => o.value === picked[0])?.label
        : `${picked.length} ${label.toLowerCase()}s`
      : undefined;
    const toggle = (v: string | null) => {
      const next = v ? (picked.includes(v) ? picked.filter((x) => x !== v) : [...picked, v]) : [];
      onChange({
        ...(legacyKey && { [legacyKey]: null }),
        [key]: next.length ? next.join(',') : null,
      });
    };
    return (
      <FilterChip
        label={label}
        selected={selected}
        options={options}
        isSelected={(v) => picked.includes(v)}
        onSelect={toggle}
        keepOpen
      />
    );
  };

  const toOptions = (list: Array<{ id: string; name: string }>) =>
    list.map((x) => ({ value: x.id, label: x.name }));

  const presetMatches = (preset: string) => {
    const r = getTransactionDateRange(preset as TransactionDatePreset);
    return r.startDate === filters.startDate && r.endDate === filters.endDate;
  };
  const hasDate = Boolean(filters.startDate || filters.endDate);
  const dateLabel = hasDate
    ? (TRANSACTION_DATE_PRESETS.find((p) => presetMatches(p.value))?.label ??
      `${filters.startDate ?? '…'} – ${filters.endDate ?? '…'}`)
    : undefined;

  return (
    <>
      {multi(
        'type',
        'Type',
        FILTER_TYPE_OPTIONS.map((o) => ({ ...o, value: String(o.value) })),
      )}
      {multi('accountIds', 'Account', toOptions(accounts), 'accountId')}
      {multi('categoryId', 'Category', toOptions(categories))}
      <FilterChip
        label="Date"
        selected={dateLabel}
        options={TRANSACTION_DATE_PRESETS}
        isSelected={presetMatches}
        onSelect={(v) =>
          onChange(
            v
              ? { ...getTransactionDateRange(v as TransactionDatePreset) }
              : { startDate: null, endDate: null },
          )
        }
      />
    </>
  );
}
