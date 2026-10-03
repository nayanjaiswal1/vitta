import { ChevronDown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { FILTER_TYPE_OPTIONS } from '@/config/select-options.config';
import {
  TRANSACTION_DATE_PRESETS,
  getTransactionDateRange,
  type TransactionDatePreset,
} from '@/config/datePresets.config';

/** URL filter params changed by a chip; `null` removes the param. */
export type FilterPatch = Record<string, string | null>;

interface Option {
  value: string;
  label: string;
}

interface ChipProps {
  label: string;
  /** Label of the selected option, or undefined when the chip isn't filtering. */
  selected?: string;
  options: Option[];
  isSelected: (value: string) => boolean;
  onSelect: (value: string | null) => void;
  /** Keep the menu open after a pick, for multi-select chips. */
  keepOpen?: boolean;
}

function FilterChip({ label, selected, options, isSelected, onSelect, keepOpen }: ChipProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={selected ? 'secondary' : 'outline'}
          size="sm"
          className="h-7 rounded-full px-3 text-xs"
        >
          <span className="max-w-[140px] truncate">{selected ?? label}</span>
          <ChevronDown className="h-3 w-3" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
        <DropdownMenuItem onSelect={() => onSelect(null)}>All</DropdownMenuItem>
        <DropdownMenuSeparator />
        {options.map((o) => (
          <DropdownMenuItem
            key={o.value}
            onSelect={(e) => {
              if (keepOpen) e.preventDefault();
              onSelect(o.value);
            }}
          >
            <Check
              className={`mr-2 h-3 w-3 ${isSelected(o.value) ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden="true"
            />
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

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
