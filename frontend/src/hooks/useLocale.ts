import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SupportedLanguage, supportedLanguages } from '@/i18n/config';
import {
  changeLanguage,
  getCurrentLanguage,
  getCurrentDirection,
  isCurrentLanguageRTL,
  getFormatLocale,
} from '@/utils/i18n';
import {
  formatCurrency,
  formatDate,
  formatTime,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  formatPercentage,
  formatCompactNumber,
} from '@/utils/formatting';

interface LocaleState {
  language: SupportedLanguage;
  direction: 'ltr' | 'rtl';
  locale: string;
}

/**
 * Hook for managing locale and internationalization
 */
export function useLocale() {
  const { i18n } = useTranslation();
  const [localeState, setLocaleState] = useState<LocaleState>({
    language: getCurrentLanguage(),
    direction: getCurrentDirection(),
    locale: getFormatLocale(),
  });

  // Update state when language changes
  useEffect(() => {
    const handleLanguageChange = () => {
      setLocaleState({
        language: getCurrentLanguage(),
        direction: getCurrentDirection(),
        locale: getFormatLocale(),
      });
    };

    // Listen for language changes
    i18n.on('languageChanged', handleLanguageChange);
    window.addEventListener('languagechange', handleLanguageChange);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
      window.removeEventListener('languagechange', handleLanguageChange);
    };
  }, [i18n]);

  // Change language
  const setLanguagePreference = useCallback(async (newLanguage: SupportedLanguage) => {
    await changeLanguage(newLanguage);
  }, []);

  // Get language info
  const languageInfo = supportedLanguages[localeState.language];

  // Formatting functions with current locale
  const format = {
    currency: (amount: number, currency: string = 'USD', options?: Intl.NumberFormatOptions) =>
      formatCurrency(amount, currency, localeState.locale, options),

    date: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      formatDate(date, localeState.locale, options),

    time: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      formatTime(date, localeState.locale, options),

    dateTime: (date: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      formatDateTime(date, localeState.locale, options),

    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, localeState.locale, options),

    relativeTime: (date: Date | string | number, baseDate?: Date) =>
      formatRelativeTime(date, localeState.locale, baseDate),

    percentage: (value: number, options?: Intl.NumberFormatOptions) =>
      formatPercentage(value, localeState.locale, options),

    compactNumber: (value: number, options?: Intl.NumberFormatOptions) =>
      formatCompactNumber(value, localeState.locale, options),
  };

  return {
    // Current language
    language: localeState.language,
    setLanguage: setLanguagePreference,

    // Language info
    languageInfo,
    languageName: languageInfo.nativeName,
    languageNameEnglish: languageInfo.name,

    // Text direction
    direction: localeState.direction,
    isRTL: localeState.direction === 'rtl',
    isLTR: localeState.direction === 'ltr',

    // Locale for formatting
    locale: localeState.locale,

    // Formatting functions
    format,

    // Available languages
    availableLanguages: supportedLanguages,
    supportedLanguages: Object.keys(supportedLanguages) as SupportedLanguage[],

    // i18n instance
    i18n,
  };
}

export default useLocale;
