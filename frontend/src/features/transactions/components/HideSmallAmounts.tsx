import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { EyeOff } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { settingsApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { USER_SETTINGS_KEY } from '@/hooks/useUserSettings';

interface HideSmallAmountsProps {
  /** The saved threshold (0 = show everything). */
  value: number;
}

/** Transactions page control: hide transactions below an amount, saved in the user's settings. */
export function HideSmallAmounts({ value }: HideSmallAmountsProps) {
  const queryClient = useQueryClient();
  const { formatLocale } = useCurrency();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value ? String(value) : '10');

  useEffect(() => {
    if (open) setDraft(value ? String(value) : '10');
  }, [open, value]);

  const save = useMutation({
    mutationFn: (hideAmountsBelow: number) => settingsApi.update({ hideAmountsBelow }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USER_SETTINGS_KEY });
      setOpen(false);
    },
    onError: () => toast.error('Could not save this preference'),
  });

  const amount = Number(draft);
  const valid = draft.trim() !== '' && Number.isFinite(amount) && amount >= 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant={value > 0 ? 'secondary' : 'outline'} size="sm">
          <EyeOff className="h-4 w-4" aria-hidden="true" />
          <span className="hidden xs:inline">
            {value > 0 ? `Hiding < ${formatLocale(value)}` : 'Hide small'}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 space-y-3">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save.mutate(amount);
          }}
        >
          <label htmlFor="hide-below" className="text-sm font-medium text-foreground">
            Hide transactions below
          </label>
          <Input
            id="hide-below"
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
          />
          <p className="text-xs text-muted-foreground">
            Saved for your account. Refunds count by their size too.
          </p>
          <div className="flex justify-end gap-2">
            {value > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={save.isPending}
                onClick={() => save.mutate(0)}
              >
                Show all
              </Button>
            )}
            <Button type="submit" size="sm" disabled={!valid || save.isPending}>
              Save
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
