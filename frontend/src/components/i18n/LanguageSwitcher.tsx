import { useState } from 'react';
import { Globe, Check } from 'lucide-react';
import { SupportedLanguage } from '@/i18n/config';
import { useLocale } from '@/hooks/useLocale';

interface LanguageSwitcherProps {
  variant?: 'select' | 'inline';
  showIcon?: boolean;
  showLabel?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  variant = 'select',
  showIcon = true,
  showLabel = true,
  className = '',
}: LanguageSwitcherProps) {
  const { language, setLanguage, availableLanguages, supportedLanguages } = useLocale();
  const [isChanging, setIsChanging] = useState(false);

  const handleLanguageChange = async (newLanguage: SupportedLanguage) => {
    if (newLanguage === language) return;

    setIsChanging(true);
    try {
      await setLanguage(newLanguage);
    } catch (error) {
      console.error('Failed to change language:', error);
    } finally {
      setIsChanging(false);
    }
  };

  if (variant === 'inline') {
    return (
      // A selected row gets a tint and a border, not a solid primary fill:
      // at full width, `bg-primary` was a glaring bar across the page in dark
      // mode. Two columns keeps nine languages from running off the fold.
      <div className={`grid gap-2 sm:grid-cols-2 ${className}`} role="radiogroup">
        {supportedLanguages.map((lang) => {
          const isSelected = language === lang;
          return (
            <button
              key={lang}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => handleLanguageChange(lang)}
              disabled={isChanging}
              className={`flex items-center justify-between gap-3 rounded-card border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                isSelected
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border bg-card text-foreground hover:bg-accent'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                {showIcon && (
                  <Globe className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {availableLanguages[lang].nativeName}
                  </span>
                  {showLabel && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {availableLanguages[lang].name}
                    </span>
                  )}
                </span>
              </span>
              {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showIcon && <Globe className="h-4 w-4 text-muted-foreground" />}
      <select
        value={language}
        onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
        disabled={isChanging}
        className="h-9 rounded-input border border-input-border bg-input-background px-3 text-sm text-input-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {supportedLanguages.map((lang) => (
          <option key={lang} value={lang}>
            {availableLanguages[lang].nativeName}
            {showLabel && ` (${availableLanguages[lang].name})`}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LanguageSwitcher;
