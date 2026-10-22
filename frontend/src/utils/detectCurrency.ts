import { SUPPORTED_CURRENCIES } from '@/stores/preferencesStore';

const DEFAULT_CURRENCY = 'INR';

/** Time zones that pin a country more reliably than the browser language (often en-US anywhere). */
const TIMEZONE_REGION: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Singapore': 'SG',
  'Asia/Tokyo': 'JP',
  'Asia/Shanghai': 'CN',
  'Asia/Hong_Kong': 'HK',
  'Asia/Seoul': 'KR',
  'Asia/Jakarta': 'ID',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Bangkok': 'TH',
  'Asia/Manila': 'PH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Asia/Colombo': 'LK',
  'Asia/Kathmandu': 'NP',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Europe/London': 'GB',
  'Europe/Zurich': 'CH',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Warsaw': 'PL',
  'Europe/Istanbul': 'TR',
  'Pacific/Auckland': 'NZ',
  'America/Sao_Paulo': 'BR',
  'America/Mexico_City': 'MX',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Africa/Johannesburg': 'ZA',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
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
  NZ: 'NZD',
  HK: 'HKD',
  KR: 'KRW',
  ID: 'IDR',
  MY: 'MYR',
  TH: 'THB',
  PH: 'PHP',
  VN: 'VND',
  PK: 'PKR',
  BD: 'BDT',
  LK: 'LKR',
  NP: 'NPR',
  BR: 'BRL',
  MX: 'MXN',
  ZA: 'ZAR',
  NG: 'NGN',
  KE: 'KES',
  TR: 'TRY',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  PL: 'PLN',
  QA: 'QAR',
  KW: 'KWD',
  // Euro area
  ...Object.fromEntries(
    'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ').map((r) => [r, 'EUR']),
  ),
};

/** Region from the time zone, else from the browser languages (a bare "hi" resolves to IN). */
function detectRegion(): string | undefined {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (TIMEZONE_REGION[timeZone]) return TIMEZONE_REGION[timeZone];
  if (timeZone.startsWith('Australia/')) return 'AU';
  for (const lang of navigator.languages ?? [navigator.language]) {
    try {
      const region = new Intl.Locale(lang).maximize().region;
      if (region && REGION_CURRENCY[region]) return region;
    } catch {
      // A malformed language tag: try the next one.
    }
  }
  return undefined;
}

/**
 * Best guess at the user's currency from the browser alone (time zone, then language region).
 * Nothing leaves the device, so there is no IP lookup and no permission prompt; falls back to
 * INR. The result is only a first guess: it is saved once and can be changed in Settings.
 */
export function detectCurrency(): string {
  const region = detectRegion();
  const currency = region && REGION_CURRENCY[region];
  return currency && SUPPORTED_CURRENCIES[currency] ? currency : DEFAULT_CURRENCY;
}
