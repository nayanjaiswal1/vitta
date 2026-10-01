/** Logo URLs for the banks and merchants recognised by `shared/brands`. */
import { matchBank } from '@shared/brands/banks';
import { matchMerchant } from '@shared/brands/merchants';
import type { BrandEntry } from '@shared/brands/match';

export interface BrandLogo {
  name: string;
  src: string;
}

const toLogo = (entry: BrandEntry | null, folder: 'banks' | 'merchants'): BrandLogo | null =>
  entry && {
    name: entry.name,
    src: `${import.meta.env.BASE_URL}logos/${folder}/${entry.slug}.svg`,
  };

/** The bank name field wins; the account's own name ("SBI Salary") is the fallback. */
export const getAccountBankLogo = (account: { bankName?: string | null; name?: string | null }) =>
  toLogo(matchBank(account.bankName) ?? matchBank(account.name), 'banks');

/** The backend stores a known merchant's canonical name, so this is a lookup, not a guess. */
export const getMerchantLogo = (merchantName: string | null | undefined) =>
  toLogo(matchMerchant(merchantName), 'merchants');
