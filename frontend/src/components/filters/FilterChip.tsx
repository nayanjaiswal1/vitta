import { ChevronDown, Check } from 'lucide-react';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/design-system';
export interface FilterChipOption {
  value: string;
  label: string;
}

interface ChipProps {
  label: string;
  /** Label of the selected option, or undefined when the chip isn't filtering. */
  selected?: string;
  options: FilterChipOption[];
  isSelected: (value: string) => boolean;
  onSelect: (value: string | null) => void;
  /** Keep the menu open after a pick, for multi-select chips. */
  keepOpen?: boolean;
  /** First menu entry, which clears the choice. */
  resetLabel?: string;
}

/** A pill that opens a menu of filter values, and shows the picked one. */
export function FilterChip({
  label,
  selected,
  options,
  isSelected,
  onSelect,
  keepOpen,
  resetLabel = 'All',
}: ChipProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={selected ? 'secondary' : 'outline'}
          size="sm"
          className="h-7 rounded-full px-3 text-xs"
          aria-label={selected ? `${label}: ${selected}` : label}
        >
          <span className="max-w-[140px] truncate">{selected ?? label}</span>
          <ChevronDown className="h-3 w-3" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
        <DropdownMenuItem onSelect={() => onSelect(null)}>{resetLabel}</DropdownMenuItem>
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
