import { SUPPORTED_CURRENCIES } from '@/stores/preferencesStore';

const DEFAULT_CURRENCY = 'INR';

/** Time zones that pin a country more reliably than the browser language (often en-US anywhere). */
const TIMEZONE_CURRENCY: Record<string, string> = {
  'Asia/Kolkata': 'INR',
  'Asia/Calcutta': 'INR',
  'Asia/Dubai': 'AED',
  'Asia/Riyadh': 'SAR',
  'Asia/Singapore': 'SGD',
  'Asia/Tokyo': 'JPY',
  'Asia/Shanghai': 'CNY',
  'Europe/London': 'GBP',
  'Europe/Zurich': 'CHF',
};

const REGION_CURRENCY: Record<string, string> = {
  IN: 'INR',
  US: 'USD',
  GB: 'GBP',
  JP: 'JPY',
  AU: 'AUD',
  CA: 'CAD',
  CN: 'CNY',
  CH: 'CHF',
  SG: 'SGD',
  AE: 'AED',
  SA: 'SAR',
  DE: 'EUR',
  FR: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  IE: 'EUR',
  PT: 'EUR',
  FI: 'EUR',
  GR: 'EUR',
};

/**
 * Best guess at the user's currency from the browser alone (time zone, then language region).
 * Nothing leaves the device; falls back to INR.
 */
export function detectCurrency(): string {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const fromZone =
    TIMEZONE_CURRENCY[timeZone] ?? (timeZone.startsWith('Australia/') ? 'AUD' : null);
  if (fromZone) return fromZone;

  for (const lang of navigator.languages ?? [navigator.language]) {
    const region = lang.split('-')[1]?.toUpperCase();
    const currency = region && REGION_CURRENCY[region];
    if (currency && SUPPORTED_CURRENCIES[currency]) return currency;
  }
  return DEFAULT_CURRENCY;
}
