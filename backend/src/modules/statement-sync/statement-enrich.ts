import type { ParsedStatement } from './statement-format';

/** Merchant keywords → category path, for lines the AI left uncategorised. First match wins. */
const GUESSES: [RegExp, string][] = [
  [
    /zomato|swiggy|restaurant|cafe|dominos|mcdonald|kfc|pizza|starbucks|bistro/i,
    'Food & Dining > Restaurants',
  ],
  [
    /blinkit|zepto|bigbasket|instamart|dmart|grocer|supermarket|jiomart/i,
    'Food & Dining > Groceries',
  ],
  [
    /uber|ola\b|rapido|irctc|redbus|abhibus|metro|railway|makemytrip|indigo|air india|goibibo/i,
    'Transport > Travel',
  ],
  [/petrol|fuel|hpcl|bpcl|iocl|shell/i, 'Transport > Fuel'],
  [/flipkart|amazon|meesho|myntra|ajio|nykaa|croma|decathlon/i, 'Shopping'],
  [
    /netflix|spotify|hotstar|prime video|youtube|claude|openai|chatgpt|google|apple|microsoft|notion|github|subscription/i,
    'Entertainment > Subscriptions',
  ],
  [
    /electricity|bescom|water bill|broadband|airtel|jio\b|vodafone|\bvi\b|recharge|gas|dth|tata play/i,
    'Bills & Utilities',
  ],
  [/pharm|apollo|medplus|1mg|hospital|clinic|diagnostic|lab\b/i, 'Health > Pharmacy'],
  [/insurance|lic\b|premium/i, 'Insurance'],
  [/bank charge|gst on|sms charge|annual fee|late fee|fee\b/i, 'Bank Charges'],
  [/\btax\b|income tax|tds/i, 'Taxes'],
  [/sweet|bakery|hotel|dhaba|chai|tea\b|canteen|juice/i, 'Food & Dining > Restaurants'],
  [/motor|garage|auto parts|tyre|service centre/i, 'Transport > Vehicle'],
  [
    /indian clearing|iccl|nse clearing|zerodha|groww|upstox|angel one|mutual fund|\bsip\b/i,
    'Investments',
  ],
  [/dividend/i, 'Dividends'],
  [/interest/i, 'Interest'],
  [/salary|payroll/i, 'Salary'],
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Fills what the AI skipped, never overriding what it gave: a category from the merchant,
 * and the person (+ lend/borrow direction) for lines paid to a name in the file's "people" list.
 */
export function enrichStatements(
  statements: ParsedStatement[],
  people: { name?: unknown; net?: unknown }[] = [],
) {
  const named = people
    .filter((p): p is { name: string; net: number } => typeof p.name === 'string' && !!p.name)
    .map((p) => ({ name: p.name.trim(), key: norm(p.name), net: Number(p.net) || 0 }));

  for (const s of statements) {
    for (const tx of s.transactions) {
      const who = tx.counterparty
        ? named.find((p) => p.key === norm(tx.counterparty!))
        : named.find((p) => p.key === norm(tx.description));
      if (who) {
        tx.counterparty = who.name;
        if (!tx.kind || tx.kind === 'unknown') {
          // They owe me (net > 0): money out is a loan, money in a repayment; the reverse if I owe them.
          const owedToMe = who.net >= 0;
          tx.kind =
            tx.type === 'expense'
              ? owedToMe
                ? 'lent'
                : 'repaid_by_me'
              : owedToMe
                ? 'repaid_to_me'
                : 'borrowed';
        }
        continue;
      }
      if (!tx.category && !tx.counterparty) {
        const hit = GUESSES.find(([re]) => re.test(tx.description));
        if (hit) tx.category = hit[1];
      }
    }
  }
  return statements;
}
