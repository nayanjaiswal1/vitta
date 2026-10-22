import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserPreferences, CurrencyInfo } from '@/types/settings.types';

export const SUPPORTED_CURRENCIES: Record<string, CurrencyInfo> = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', name: 'Indian Rupee' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', name: 'Euro' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
  JPY: { code: 'JPY', symbol: '¥', locale: 'ja-JP', name: 'Japanese Yen' },
  AUD: { code: 'AUD', symbol: 'A$', locale: 'en-AU', name: 'Australian Dollar' },
  CAD: { code: 'CAD', symbol: 'C$', locale: 'en-CA', name: 'Canadian Dollar' },
  CNY: { code: 'CNY', symbol: '¥', locale: 'zh-CN', name: 'Chinese Yuan' },
  CHF: { code: 'CHF', symbol: 'Fr', locale: 'de-CH', name: 'Swiss Franc' },
  SGD: { code: 'SGD', symbol: 'S$', locale: 'en-SG', name: 'Singapore Dollar' },
  AED: { code: 'AED', symbol: 'د.إ', locale: 'ar-AE', name: 'UAE Dirham' },
  SAR: { code: 'SAR', symbol: '﷼', locale: 'ar-SA', name: 'Saudi Riyal' },
  NZD: { code: 'NZD', symbol: 'NZ$', locale: 'en-NZ', name: 'New Zealand Dollar' },
  HKD: { code: 'HKD', symbol: 'HK$', locale: 'zh-HK', name: 'Hong Kong Dollar' },
  KRW: { code: 'KRW', symbol: '₩', locale: 'ko-KR', name: 'South Korean Won' },
  IDR: { code: 'IDR', symbol: 'Rp', locale: 'id-ID', name: 'Indonesian Rupiah' },
  MYR: { code: 'MYR', symbol: 'RM', locale: 'ms-MY', name: 'Malaysian Ringgit' },
  THB: { code: 'THB', symbol: '฿', locale: 'th-TH', name: 'Thai Baht' },
  PHP: { code: 'PHP', symbol: '₱', locale: 'en-PH', name: 'Philippine Peso' },
  VND: { code: 'VND', symbol: '₫', locale: 'vi-VN', name: 'Vietnamese Dong' },
  PKR: { code: 'PKR', symbol: 'Rs', locale: 'ur-PK', name: 'Pakistani Rupee' },
  BDT: { code: 'BDT', symbol: '৳', locale: 'bn-BD', name: 'Bangladeshi Taka' },
  LKR: { code: 'LKR', symbol: 'Rs', locale: 'si-LK', name: 'Sri Lankan Rupee' },
  NPR: { code: 'NPR', symbol: 'Rs', locale: 'ne-NP', name: 'Nepalese Rupee' },
  BRL: { code: 'BRL', symbol: 'R$', locale: 'pt-BR', name: 'Brazilian Real' },
  MXN: { code: 'MXN', symbol: 'MX$', locale: 'es-MX', name: 'Mexican Peso' },
  ZAR: { code: 'ZAR', symbol: 'R', locale: 'en-ZA', name: 'South African Rand' },
  NGN: { code: 'NGN', symbol: '₦', locale: 'en-NG', name: 'Nigerian Naira' },
  KES: { code: 'KES', symbol: 'KSh', locale: 'en-KE', name: 'Kenyan Shilling' },
  TRY: { code: 'TRY', symbol: '₺', locale: 'tr-TR', name: 'Turkish Lira' },
  SEK: { code: 'SEK', symbol: 'kr', locale: 'sv-SE', name: 'Swedish Krona' },
  NOK: { code: 'NOK', symbol: 'kr', locale: 'nb-NO', name: 'Norwegian Krone' },
  DKK: { code: 'DKK', symbol: 'kr', locale: 'da-DK', name: 'Danish Krone' },
  PLN: { code: 'PLN', symbol: 'zł', locale: 'pl-PL', name: 'Polish Zloty' },
  QAR: { code: 'QAR', symbol: 'ر.ق', locale: 'ar-QA', name: 'Qatari Riyal' },
  KWD: { code: 'KWD', symbol: 'د.ك', locale: 'ar-KW', name: 'Kuwaiti Dinar' },
};

interface PreferencesState {
  preferences: UserPreferences;
  setCurrency: (currency: string) => void;
  setLocale: (locale: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  setLanguage: (language: string) => void;
  setPreferences: (preferences: Partial<UserPreferences>) => void;
  getCurrencyInfo: () => CurrencyInfo;
  reset: () => void;
}

const defaultPreferences: UserPreferences = {
  currency: 'INR', // Default to Indian Rupee
  locale: 'en-IN',
  dateFormat: 'dd/MM/yyyy',
  theme: 'light',
  language: 'en',
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      preferences: defaultPreferences,

      setCurrency: (currency: string) =>
        set((state) => {
          const currencyInfo = SUPPORTED_CURRENCIES[currency];
          return {
            preferences: {
              ...state.preferences,
              currency,
              locale: currencyInfo?.locale || state.preferences.locale,
            },
          };
        }),

      setLocale: (locale: string) =>
        set((state) => ({
          preferences: { ...state.preferences, locale },
        })),

      setTheme: (theme: 'light' | 'dark' | 'auto') =>
        set((state) => ({
          preferences: { ...state.preferences, theme },
        })),

      setLanguage: (language: string) =>
        set((state) => ({
          preferences: { ...state.preferences, language },
        })),

      setPreferences: (newPreferences: Partial<UserPreferences>) =>
        set((state) => ({
          preferences: { ...state.preferences, ...newPreferences },
        })),

      getCurrencyInfo: (): CurrencyInfo => {
        const { preferences } = get();
        return SUPPORTED_CURRENCIES[preferences.currency] || SUPPORTED_CURRENCIES['INR'];
      },

      reset: () => set({ preferences: defaultPreferences }),
    }),
    {
      name: 'user-preferences',
      version: 1,
    },
  ),
);

// Helper function to get currency symbol
export function getCurrencySymbol(currencyCode?: string): string {
  if (currencyCode && SUPPORTED_CURRENCIES[currencyCode]) {
    return SUPPORTED_CURRENCIES[currencyCode].symbol;
  }

  // Fallback to user preference
  const preferences = usePreferencesStore.getState().preferences;
  return SUPPORTED_CURRENCIES[preferences.currency]?.symbol || '₹';
}

// Helper function to format currency with user preference
export function formatCurrencyWithPreference(amount: number, currencyCode?: string): string {
  const preferences = usePreferencesStore.getState().preferences;
  const currency = currencyCode || preferences.currency;
  const locale = SUPPORTED_CURRENCIES[currency]?.locale || preferences.locale;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
}
