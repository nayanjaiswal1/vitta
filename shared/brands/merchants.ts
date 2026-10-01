/**
 * Well-known merchants. The backend uses them to fill and tidy `Transaction.merchantName`
 * ("UPI/SWIGGY/4123@axisbank" or "SWIGGY LIMITED" → "Swiggy"); the frontend shows the logo
 * at `public/logos/merchants/<slug>.svg`. To add one: a row in merchant-list.json, then
 * `node scripts/fetch-merchant-logos.mjs` from frontend/.
 *
 * Payment apps (Paytm, PhonePe, GPay) are left out on purpose: in UPI descriptions they're
 * the rail the money went through, not who was paid.
 */
import MERCHANTS from './merchant-list.json';
import { createBrandMatcher, type BrandEntry } from './match';

export interface Merchant extends BrandEntry {
  /** Website, used to fetch the logo. */
  domain: string;
}

export const matchMerchant = createBrandMatcher<Merchant>(MERCHANTS);

/** A known brand's canonical name ("SWIGGY LIMITED" → "Swiggy"); anything else trimmed, as typed. */
export function canonicalMerchantName(name: string | null | undefined): string | null {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  return matchMerchant(trimmed)?.name ?? trimmed;
}
