import ThemeToggle from '@/components/theme/ThemeToggle';
import { useTheme } from '@/contexts/ThemeContext';
import { Sun, Moon, Monitor, Globe, Languages, Coins, CalendarClock, Lock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { SUPPORTED_CURRENCIES, usePreferencesStore } from '@/stores/preferencesStore';
import { useUpdateUserSettings, useUserSettings } from '@/hooks/useUserSettings';
import { DatePicker } from '@/components/ui/date-picker';
import { Button } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { useLocale } from '@/hooks/useLocale';
import { useTranslation } from 'react-i18next';

const DATE_SETTINGS = [
  {
    key: 'trackingStartDate',
    icon: CalendarClock,
    label: 'Start tracking from',
    hint: 'Older transactions are kept and listed, but left out of totals, budgets, reports and insights. Account balances stay real.',
  },
  {
    key: 'lockedUntil',
    icon: Lock,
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
    <div className="space-y-4">
      {DATE_SETTINGS.map(({ key, icon: Icon, label, hint }) => {
        const value: string = settings?.preferences?.[key] ?? '';
        return (
          <div key={key}>
            <label className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
              <Icon className="h-4 w-4" />
              {label}
            </label>
            <div className="flex items-center gap-2">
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
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          </div>
        );
      })}
    </div>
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

  const themeDescriptions = {
    light: 'Always use light theme regardless of system settings',
    dark: 'Always use dark theme regardless of system settings',
    system: 'Automatically switch between light and dark based on your system preferences',
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">
          {t('appearance.title', 'Appearance Settings')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose how the application looks to you. Select your currency, language and theme.
        </p>
      </div>

      {/* Language Settings */}
      <div className="space-y-4">
        <div>
          <label className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <Languages className="h-4 w-4" />
            {t('appearance.language', 'Language')}
          </label>
          <LanguageSwitcher variant="inline" showIcon showLabel />
        </div>

        <div>
          <label
            htmlFor="currency"
            className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground"
          >
            <Coins className="h-4 w-4" />
            Currency
          </label>
          <select
            id="currency"
            value={currency}
            disabled={saveSettings.isPending}
            onChange={(e) => changeCurrency(e.target.value)}
            className="h-9 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20"
          >
            {Object.values(SUPPORTED_CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.symbol} {c.code} — {c.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            Used for totals, reports and AI insights. Accounts can still have their own currency.
          </p>
        </div>

        {isRTL && (
          <div className="rounded-lg border border-border bg-muted/50 p-4">
            <div className="flex items-start gap-3">
              <Globe className="h-5 w-5 text-primary mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  Right-to-Left (RTL) Layout Active
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The layout has been automatically adjusted for RTL languages.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <TransactionDates />

      {/* Theme Settings */}
      <div className="space-y-4">
        <div>
          <label className="mb-3 block text-sm font-medium text-foreground">
            {t('appearance.theme', 'Theme')}
          </label>
          <ThemeToggle />
        </div>

        <div className="rounded-lg border border-border bg-muted/50 p-4">
          <div className="flex items-start gap-3">
            {theme === 'light' && <Sun className="h-5 w-5 text-primary mt-0.5" />}
            {theme === 'dark' && <Moon className="h-5 w-5 text-primary mt-0.5" />}
            {theme === 'system' && <Monitor className="h-5 w-5 text-primary mt-0.5" />}
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                Current: {theme.charAt(0).toUpperCase() + theme.slice(1)} theme
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{themeDescriptions[theme]}</p>
              {theme === 'system' && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Currently displaying:{' '}
                  <span className="font-medium text-foreground">{actualTheme}</span> mode
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-sm font-medium text-foreground mb-3">Preview</h3>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-primary"></div>
            <div className="flex-1">
              <div className="h-3 w-24 rounded bg-foreground"></div>
              <div className="mt-2 h-2 w-32 rounded bg-muted-foreground"></div>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <div className="h-2 w-full rounded bg-muted-foreground"></div>
            <div className="mt-2 h-2 w-3/4 rounded bg-muted-foreground"></div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <h3 className="text-sm font-medium text-foreground mb-2">Tips</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>Your theme preference is saved locally and will persist across sessions</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>
              System theme automatically adjusts based on your operating system's dark mode setting
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary">•</span>
            <span>
              You can also toggle the theme quickly using the button in the top navigation bar
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
