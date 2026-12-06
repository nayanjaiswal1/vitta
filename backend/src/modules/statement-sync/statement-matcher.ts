import { StatementTx } from './statement-format';

/**
 * An app transaction as the statement's account sees it: `type` is the direction of money for
 * THIS account and `amount` is always positive, so it compares 1:1 with a statement line. A
 * transfer is income on the receiving account and expense on the sending one; a refund (a
 * negative expense) is income.
 */
export interface AppTx {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string | null;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  kind?: 'transfer' | 'refund';
  /** For a transfer: the account on the other side. */
  counterAccountId?: string;
  referenceNumber: string | null;
  /** Already itemised (has line items), so a file's invoice items won't be added to it. */
  hasItems?: boolean;
  /**
   * Came from (or was confirmed by) another statement or document. It can still match a line,
   * but is never offered for deletion: a line missing from this file doesn't outweigh another
   * statement saying it happened.
   */
  fromStatement?: boolean;
}

/** A statement line whose other side is (or should become) a transfer with another account. */
export interface TransferSuggestion {
  accountId: string;
  accountName: string;
  /** The other side is already in the app as a plain income/expense: convert it, don't add. */
  existingTransactionId?: string;
  existingDescription?: string;
  /** The other side is a line of another statement in the same file. */
  pair?: { statement: number; row: number };
}

/** A line with no match here whose twin is already in the app, but under another account. */
export interface ElsewhereSuggestion {
  transactionId: string;
  accountId: string;
  accountName: string;
  description: string;
  date: string;
}

export interface StatementMatch {
  tx: StatementTx;
  /** The app transaction this statement line is the same real-world event as, if any. */
  match: AppTx | null;
  transfer?: TransferSuggestion;
  /** Same amount, direction and about the same day, recorded on another account: move it here. */
  elsewhere?: ElsewhereSuggestion;
  /** A card bill paid from this account whose card couldn't be told: the user picks it. */
  billPayment?: boolean;
  /** Money in on a card that isn't the bill payment: saved as a refund (negative expense). */
  refund?: boolean;
}

export interface MatchResult {
  lines: StatementMatch[];
  /**
   * App transactions inside the statement's date range that no statement line claimed (and
   * that no other statement vouches for); the review offers to delete them.
   */
  onlyInApp: AppTx[];
}

/** How far apart (in days) a statement line and an app transaction may be and still pair up. */
export const MATCH_WINDOW_DAYS = 3;
const DAY_MS = 86_400_000;

/**
 * Pairs statement lines with existing app transactions, one-to-one.
 *
 * A pair is a candidate when the reference numbers agree, or the amount agrees within the
 * date window, or the description is clearly the same within 2 days (amount typo in the
 * app). All candidates are scored and taken best-first, so the strongest evidence wins
 * when several lines could claim the same transaction.
 */
export function matchStatement(statement: StatementTx[], app: AppTx[]): MatchResult {
  const byDay = new Map<number, AppTx[]>();
  for (const a of app) {
    const day = dayNumber(a.date);
    byDay.set(day, [...(byDay.get(day) ?? []), a]);
  }

  const candidates: { s: number; a: AppTx; score: number }[] = [];
  statement.forEach((tx, s) => {
    const day = dayNumber(tx.date);
    const tokens = tokenize(tx.description);
    for (let offset = -MATCH_WINDOW_DAYS; offset <= MATCH_WINDOW_DAYS; offset++) {
      for (const a of byDay.get(day + offset) ?? []) {
        const refMatch =
          !!tx.referenceNumber && !!a.referenceNumber && tx.referenceNumber === a.referenceNumber;
        const amountMatch = Math.abs(tx.amount - a.amount) < 0.005;
        const similarity = overlap(tokens, tokenize(a.description));
        const dayGap = Math.abs(offset);
        if (!refMatch && !amountMatch && !(dayGap <= 2 && similarity >= 0.5)) continue;

        const directionScore = a.type === tx.type ? 10 : -10;
        candidates.push({
          s,
          a,
          score:
            (refMatch ? 100 : 0) +
            (amountMatch ? 50 : 0) +
            similarity * 20 +
            directionScore -
            dayGap * 5,
        });
      }
    }
  });

  candidates.sort((x, y) => y.score - x.score);
  const matchOf = new Map<number, AppTx>();
  const claimed = new Set<string>();
  for (const c of candidates) {
    if (matchOf.has(c.s) || claimed.has(c.a.id)) continue;
    matchOf.set(c.s, c.a);
    claimed.add(c.a.id);
  }

  const days = statement.map((tx) => tx.date).sort();
  const [first, last] = [days[0], days[days.length - 1]];
  return {
    lines: statement.map((tx, s) => ({ tx, match: matchOf.get(s) ?? null })),
    onlyInApp: app.filter(
      (a) => !claimed.has(a.id) && !a.fromStatement && a.date >= first && a.date <= last,
    ),
  };
}

export function dayNumber(isoDay: string): number {
  return Math.round(Date.parse(`${isoDay}T00:00:00Z`) / DAY_MS);
}

/** 0..1 word overlap between two descriptions. */
export function descriptionSimilarity(a: string, b: string): number {
  return overlap(tokenize(a), tokenize(b));
}

/** Words of 3+ letters; digits are dropped because bank descriptions are full of volatile ids. */
function tokenize(text: string): Set<string> {
  return new Set(text.toLowerCase().match(/[a-z]{3,}/g) ?? []);
}

/**
 * Overlap coefficient rather than Jaccard: "Swiggy" vs "UPI/SWIGGY/4123@ybl" should score
 * 1, because the user's short label is fully contained in the bank's noisy one.
 */
function overlap(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const t of a) if (b.has(t)) shared++;
  return shared / Math.min(a.size, b.size);
}
