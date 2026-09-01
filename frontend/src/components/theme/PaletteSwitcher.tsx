import { Palette as PaletteIcon, Check } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import type { Palette } from '@/types/context.types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@components/ui/dropdown-menu';

export const PALETTE_OPTIONS: { value: Palette; label: string; swatch: string }[] = [
  { value: 'trust', label: 'Trust & Clarity', swatch: 'linear-gradient(135deg, #0B1F3A 50%, #D97706 50%)' },
  { value: 'wealth', label: 'Modern Wealth', swatch: 'linear-gradient(135deg, #0F172A 50%, #8B5CF6 50%)' },
  { value: 'indigo', label: 'Calm Indigo', swatch: 'linear-gradient(135deg, #4338CA 50%, #059669 50%)' },
];

export default function PaletteSwitcher() {
  const { palette, setPalette } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change color theme" title="Color theme" type="button">
          <PaletteIcon className="h-5 w-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Color theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {PALETTE_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => setPalette(option.value)}
            className="flex items-center gap-2"
          >
            <span
              className="h-4 w-4 shrink-0 rounded-full border border-border"
              style={{ background: option.swatch }}
              aria-hidden="true"
            />
            <span className="flex-1">{option.label}</span>
            {palette === option.value && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
