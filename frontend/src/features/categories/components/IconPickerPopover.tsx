import { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import { Tag } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { CATEGORY_ICON_VOCABULARY } from '../constants/categoryIconVocabulary';

function ResolvedIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = name
    ? ((LucideIcons as any)[name] as React.ComponentType<{ className?: string }>)
    : undefined;
  return Icon ? <Icon className={className} /> : <Tag className={className} />;
}

interface IconPickerPopoverProps {
  value?: string | null;
  color?: string | null;
  onChange: (icon: string) => void;
  disabled?: boolean;
}

export default function IconPickerPopover({
  value,
  color,
  onChange,
  disabled,
}: IconPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const swatch = color || 'hsl(var(--primary))';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md ring-1 ring-inset ring-border/60 transition-shadow hover:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            backgroundColor: `color-mix(in srgb, ${swatch} 16%, transparent)`,
            color: swatch,
          }}
          aria-label="Change icon"
          title="Change icon"
        >
          <ResolvedIcon name={value} className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Pick an icon
        </p>
        <div className="grid grid-cols-8 gap-1">
          {CATEGORY_ICON_VOCABULARY.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                onChange(name);
                setOpen(false);
              }}
              title={name}
              className={`flex h-7 w-7 items-center justify-center rounded transition-colors hover:bg-accent ${
                value === name
                  ? 'bg-primary/10 text-primary ring-1 ring-primary'
                  : 'text-foreground'
              }`}
            >
              <ResolvedIcon name={name} className="h-4 w-4" />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
