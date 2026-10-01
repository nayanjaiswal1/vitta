import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { settingsApi } from '@services/api';
import { useCurrency } from '@/hooks/useCurrency';
import { USER_SETTINGS_KEY } from '@/hooks/useUserSettings';

/** Threshold used until the user saves their own (0 = show everything). */
export const DEFAULT_HIDE_BELOW = 10;

/** The user's "hide transactions below" threshold: their saved value, else the default. */
export function hideBelowFrom(preferences?: { hideAmountsBelow?: unknown }): number {
  const saved = preferences?.hideAmountsBelow;
  return saved === undefined || saved === null ? DEFAULT_HIDE_BELOW : Number(saved) || 0;
}

/** Saves the threshold to the user's settings. */
function useSaveHideBelow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hideAmountsBelow: number) => settingsApi.update({ hideAmountsBelow }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: USER_SETTINGS_KEY });
    },
    onError: () => toast.error('Could not save this preference'),
  });
}

interface HideSmallAmountsProps {
  /** The saved threshold (0 = show everything). */
  value: number;
}

/** Filter-modal section: hide transactions below an amount, saved in the user's settings. */
export function HideSmallAmounts({ value }: HideSmallAmountsProps) {
  const { formatLocale } = useCurrency();
  const fallback = String(value || DEFAULT_HIDE_BELOW);
  const [draft, setDraft] = useState(fallback);

  useEffect(() => {
    setDraft(fallback);
  }, [fallback]);

  const save = useSaveHideBelow();

  const amount = Number(draft);
  const valid = draft.trim() !== '' && Number.isFinite(amount) && amount >= 0;

  return (
    <form
      className="space-y-2 border-b border-border pb-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) save.mutate(amount);
      }}
    >
      <label htmlFor="hide-below" className="block text-sm font-medium text-foreground">
        Hide transactions below
        {value > 0 && (
          <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-normal text-primary">
            Applied: hiding &lt; {formatLocale(value)}
          </span>
        )}
      </label>
      <div className="flex gap-2">
        <Input
          id="hide-below"
          type="number"
          min={0}
          step="any"
          inputMode="decimal"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <Button type="submit" size="sm" disabled={!valid || save.isPending}>
          Save
        </Button>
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
      </div>
      <p className="text-xs text-muted-foreground">
        Saved for your account. Refunds count by their size too.
      </p>
    </form>
  );
}
