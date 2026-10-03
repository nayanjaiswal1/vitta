import ThemeToggle from '@/components/theme/ThemeToggle';
import { useTheme } from '@/contexts/ThemeContext';
import { toast } from 'react-hot-toast';
import { SUPPORTED_CURRENCIES, usePreferencesStore } from '@/stores/preferencesStore';
import { useUpdateUserSettings, useUserSettings } from '@/hooks/useUserSettings';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { useLocale } from '@/hooks/useLocale';
import { useTranslation } from 'react-i18next';
import { SettingsSection, SettingRow } from './SettingsSection';

const DATE_SETTINGS = [
  {
    key: 'trackingStartDate',
    label: 'Start tracking from',
    hint: 'Older transactions are kept and listed, but left out of totals, budgets, reports and insights. Account balances stay real.',
  },
  {
    key: 'lockedUntil',
    label: 'Lock transactions up to',
    hint: 'Transactions on or before this day can’t be added, edited or deleted (imports skip them), so closed months stay put.',
  },
] as const;

/** Tracking start (calculations ignore older rows) + lock date (no writes); both server-side. */
function TransactionDates() {
  const { data: settings } = useUserSettings();
  const saveSettings = useUpdateUserSettings();
  const save = (key: string, value: string | null) =>
    saveSettings.mutate(
      { [key]: value },
      { onError: () => toast.error('Could not save this date') },
    );

  return (
    <SettingsSection title="Transaction dates">
      {DATE_SETTINGS.map(({ key, label, hint }) => {
        const value: string = settings?.preferences?.[key] ?? '';
        return (
          <SettingRow key={key} label={label} hint={hint}>
            <DatePicker
              value={value}
              onChange={(v) => save(key, v)}
              placeholder="Not set"
              disabled={saveSettings.isPending}
              aria-label={label}
            />
            {value && (
              <Button
                variant="ghost"
                size="sm"
                disabled={saveSettings.isPending}
                onClick={() => save(key, null)}
              >
                Clear
              </Button>
            )}
          </SettingRow>
        );
      })}
    </SettingsSection>
  );
}

export default function AppearanceTab() {
  const { theme, actualTheme } = useTheme();
  const { isRTL } = useLocale();
  const { t } = useTranslation('settings');
  const currency = usePreferencesStore((s) => s.preferences.currency);
  const setCurrency = usePreferencesStore((s) => s.setCurrency);
  const saveSettings = useUpdateUserSettings();

  const changeCurrency = (code: string) =>
    saveSettings.mutate(
      { currency: code },
      {
        onSuccess: () => setCurrency(code),
        onError: () => toast.error('Could not save your currency'),
      },
    );

  return (
    <div className="space-y-4">
      <SettingsSection title="Display">
        <SettingRow
          label={t('appearance.language', 'Language')}
          hint={isRTL ? 'Right-to-left layout is on for this language.' : undefined}
        >
          <LanguageSwitcher variant="select" showIcon={false} />
        </SettingRow>
        <SettingRow
          label="Currency"
          hint="Used for totals, reports and insights. Accounts can keep their own currency."
        >
          <select
            id="currency"
            aria-label="Currency"
            value={currency}
            disabled={saveSettings.isPending}
            onChange={(e) => changeCurrency(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 sm:w-64"
          >
            {Object.values(SUPPORTED_CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.symbol} {c.code} — {c.name}
              </option>
            ))}
          </select>
        </SettingRow>
        <SettingRow
          label={t('appearance.theme', 'Theme')}
          hint={theme === 'system' ? `Follows your device — currently ${actualTheme}.` : undefined}
        >
          <ThemeToggle />
        </SettingRow>
      </SettingsSection>

      <TransactionDates />
    </div>
  );
}
