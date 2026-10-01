/**
 * Indian banks, recognised in an account's bank name or its own name ("HDFC Savings").
 * The frontend shows `public/logos/banks/<slug>.svg` — the `symbol.svg` files from
 * https://github.com/praveenpuglia/indian-banks (commit 131d610); the slug is the bank's IFSC
 * prefix in lower case. To add a bank: copy its symbol there and add one row below.
 */
import { createBrandMatcher, type BrandEntry } from './match';

const BANKS: BrandEntry[] = [
  { slug: 'airp', name: 'Airtel Payments Bank', aliases: ['airtel payments', 'airtel bank'] },
  { slug: 'aubl', name: 'AU Small Finance Bank', aliases: ['au bank', 'au small finance'] },
  { slug: 'barb', name: 'Bank of Baroda', aliases: ['baroda', 'bob', 'bobcard'] },
  { slug: 'bdbl', name: 'Bandhan Bank', aliases: ['bandhan'] },
  { slug: 'bkid', name: 'Bank of India', aliases: ['boi'] },
  { slug: 'cbin', name: 'Central Bank of India', aliases: ['central bank'] },
  { slug: 'ciub', name: 'City Union Bank', aliases: ['cub'] },
  { slug: 'cnrb', name: 'Canara Bank', aliases: ['canara'] },
  { slug: 'csbk', name: 'CSB Bank', aliases: ['csb', 'catholic syrian bank'] },
  { slug: 'dcbl', name: 'DCB Bank', aliases: ['dcb'] },
  { slug: 'dlxb', name: 'Dhanalakshmi Bank', aliases: ['dhanlaxmi', 'dhanalakshmi'] },
  { slug: 'esmf', name: 'ESAF Small Finance Bank', aliases: ['esaf'] },
  { slug: 'fdrl', name: 'Federal Bank', aliases: [] },
  { slug: 'fino', name: 'FINO Payments Bank', aliases: ['fino'] },
  { slug: 'hdfc', name: 'HDFC Bank', aliases: ['hdfc'] },
  { slug: 'ibkl', name: 'IDBI Bank', aliases: ['idbi'] },
  { slug: 'icic', name: 'ICICI Bank', aliases: ['icici'] },
  { slug: 'idfb', name: 'IDFC First Bank', aliases: ['idfc'] },
  { slug: 'idib', name: 'Indian Bank', aliases: [] },
  { slug: 'indb', name: 'IndusInd Bank', aliases: ['indusind'] },
  { slug: 'ioba', name: 'Indian Overseas Bank', aliases: ['iob'] },
  {
    slug: 'jaka',
    name: 'Jammu and Kashmir Bank',
    aliases: ['j k bank', 'jk bank', 'jammu kashmir bank'],
  },
  { slug: 'jiop', name: 'Jio Payments Bank', aliases: ['jio payments'] },
  { slug: 'karb', name: 'Karnataka Bank', aliases: [] },
  { slug: 'kkbk', name: 'Kotak Mahindra Bank', aliases: ['kotak'] },
  { slug: 'kvbl', name: 'Karur Vysya Bank', aliases: ['kvb', 'karur vysya'] },
  { slug: 'mahb', name: 'Bank of Maharashtra', aliases: ['mahabank'] },
  { slug: 'ntbl', name: 'The Nainital Bank', aliases: ['nainital bank'] },
  { slug: 'psib', name: 'Punjab and Sind Bank', aliases: ['punjab sind bank', 'punjab & sind'] },
  { slug: 'punb', name: 'Punjab National Bank', aliases: ['pnb'] },
  { slug: 'pytm', name: 'Paytm Payments Bank', aliases: ['paytm'] },
  { slug: 'ratn', name: 'RBL Bank', aliases: ['rbl', 'ratnakar bank'] },
  { slug: 'sbin', name: 'State Bank of India', aliases: ['sbi'] },
  { slug: 'scbl', name: 'Standard Chartered Bank', aliases: ['standard chartered', 'scb'] },
  { slug: 'sibl', name: 'South Indian Bank', aliases: [] },
  { slug: 'tmbl', name: 'Tamilnad Mercantile Bank', aliases: ['tmb'] },
  { slug: 'ubin', name: 'Union Bank of India', aliases: ['union bank'] },
  { slug: 'ucba', name: 'UCO Bank', aliases: ['uco'] },
  { slug: 'ujvn', name: 'Ujjivan Small Finance Bank', aliases: ['ujjivan'] },
  { slug: 'utib', name: 'Axis Bank', aliases: ['axis'] },
  { slug: 'yesb', name: 'Yes Bank', aliases: [] },
];

export const matchBank = createBrandMatcher(BANKS);
