import type { AppTx, ApplyPayload, PreviewStatement, StatementTx, TransferSuggestion } from './api';

export type Diff = 'amount' | 'date' | 'type';

export type ReviewItem =
  | { key: string; kind: 'matched'; tx: StatementTx; app: AppTx }
  | { key: string; kind: 'differs'; tx: StatementTx; app: AppTx; diffs: Diff[] }
  | { key: string; kind: 'new'; tx: StatementTx; transfer?: Transfer }
  | { key: string; kind: 'missing'; app: AppTx };

export type ActionableItem = Exclude<ReviewItem, { kind: 'matched' }>;

/** A new line saved as a transfer with another account (e.g. a card bill paid from the bank). */
export type Transfer = Pick<
  TransferSuggestion,
  'accountId' | 'existingTransactionId' | 'existingDescription' | 'pair'
>;

/** The user's edits to one statement's review; everything else is derived. */
export interface ReviewChoices {
  /** Statement row → app transaction id it's linked to, or null to force "no match". */
  links: Record<number, string | null>;
  /** Item key → whether its action is selected; absent means the default for its kind. */
  selected: Record<string, boolean>;
  /** Statement row → account it's a transfer with, or null for "not a transfer"; absent means
   * the server's suggestion. */
  transfers: Record<number, string | null>;
}

export const emptyChoices = (): ReviewChoices => ({ links: {}, selected: {}, transfers: {} });

/** The user's transfer choice for a line, falling back to the server's suggestion. */
function transferFor(
  line: PreviewStatement['lines'][number],
  choices: ReviewChoices,
): Transfer | undefined {
  const chosen = choices.transfers[line.tx.row];
  if (chosen === null) return undefined;
  if (chosen === undefined || chosen === line.transfer?.accountId) return line.transfer;
  return { accountId: chosen };
}

/** Safe defaults: fix and add from the statement, but never delete unless the user opts in. */
const SELECTED_BY_DEFAULT: Record<ActionableItem['kind'], boolean> = {
  differs: true,
  new: true,
  missing: false,
};

export function diffsBetween(tx: StatementTx, app: AppTx): Diff[] {
  const diffs: Diff[] = [];
  if (Math.abs(tx.amount - app.amount) >= 0.005) diffs.push('amount');
  if (tx.date !== app.date) diffs.push('date');
  // A transfer's direction is fixed by its two accounts; don't "correct" it.
  if (app.kind !== 'transfer' && app.type !== tx.type) diffs.push('type');
  return diffs;
}

export function buildItems(statement: PreviewStatement, choices: ReviewChoices): ReviewItem[] {
  const pool = new Map<string, AppTx>();
  for (const a of statement.onlyInApp) pool.set(a.id, a);
  for (const l of statement.lines) if (l.match) pool.set(l.match.id, l.match);

  // User links win over the automatic pairing, so resolve them first.
  const claimed = new Set<string>();
  const matchOf = new Map<number, AppTx | null>();
  for (const l of statement.lines) {
    const link = choices.links[l.tx.row];
    if (link === undefined) continue;
    const app = link === null ? null : (pool.get(link) ?? null);
    if (app && claimed.has(app.id)) continue;
    matchOf.set(l.tx.row, app);
    if (app) claimed.add(app.id);
  }
  for (const l of statement.lines) {
    if (matchOf.has(l.tx.row)) continue;
    const app = l.match && !claimed.has(l.match.id) ? l.match : null;
    matchOf.set(l.tx.row, app);
    if (app) claimed.add(app.id);
  }

  const items: ReviewItem[] = statement.lines.map((line) => {
    const { tx } = line;
    const key = `row:${tx.row}`;
    const app = matchOf.get(tx.row);
    if (!app) return { key, kind: 'new', tx, transfer: transferFor(line, choices) };
    const diffs = diffsBetween(tx, app);
    return diffs.length
      ? { key, kind: 'differs', tx, app, diffs }
      : { key, kind: 'matched', tx, app };
  });
  for (const app of pool.values()) {
    if (!claimed.has(app.id)) items.push({ key: `app:${app.id}`, kind: 'missing', app });
  }
  return items;
}

export function isSelected(item: ActionableItem, choices: ReviewChoices): boolean {
  return choices.selected[item.key] ?? SELECTED_BY_DEFAULT[item.kind];
}

export function countKinds(items: ReviewItem[]) {
  const counts = { matched: 0, differs: 0, new: 0, missing: 0 };
  for (const i of items) counts[i.kind]++;
  return counts;
}

/** App transactions a statement line could still be linked to by hand. */
export function linkableApps(items: ReviewItem[]): AppTx[] {
  return items.flatMap((i) => (i.kind === 'missing' ? [i.app] : []));
}

/**
 * Turns the selected actions of the given statements into one apply request. An account is
 * marked reconciled only when, after this apply, app and statement agree line for line.
 *
 * A transfer paired across two statements of the file is sent once, from its sending side;
 * the receiving side is left out only when that sending side is in this same apply.
 */
export function buildApplyPayload(
  statements: { index: number; statement: PreviewStatement; choices: ReviewChoices }[],
): ApplyPayload {
  const payload: ApplyPayload = { creates: [], updates: [], deletes: [], reconciledAccountIds: [] };
  const itemsOf = new Map(statements.map((s) => [s.index, buildItems(s.statement, s.choices)]));

  const sentBySender = (item: Extract<ReviewItem, { kind: 'new' }>, accountId: string) => {
    const pair = item.transfer?.pair;
    if (!pair || item.tx.type !== 'income') return false;
    const sender = statements.find((s) => s.index === pair.statement);
    const other = itemsOf
      .get(pair.statement)
      ?.find((i) => i.kind === 'new' && i.tx.row === pair.row);
    return (
      !!sender &&
      other?.kind === 'new' &&
      isSelected(other, sender.choices) &&
      other.transfer?.accountId === accountId
    );
  };

  for (const { index, statement, choices } of statements) {
    const account = statement.account;
    if (!account) continue;

    let leftovers = statement.errors.length;
    for (const item of itemsOf.get(index)!) {
      if (item.kind === 'matched') continue;
      if (!isSelected(item, choices)) {
        leftovers++;
        continue;
      }
      if (item.kind === 'new') {
        if (sentBySender(item, account.id)) continue;
        const { date, description, amount, type, referenceNumber } = item.tx;
        payload.creates.push({
          accountId: account.id,
          date,
          description,
          amount,
          type,
          referenceNumber,
          ...(item.transfer && {
            transferAccountId: item.transfer.accountId,
            existingTransactionId: item.transfer.existingTransactionId,
          }),
        });
      } else if (item.kind === 'differs') {
        payload.updates.push({
          transactionId: item.app.id,
          ...(item.diffs.includes('amount') && { amount: item.tx.amount }),
          ...(item.diffs.includes('date') && { date: item.tx.date }),
          ...(item.diffs.includes('type') && { type: item.tx.type }),
        });
      } else {
        payload.deletes.push(item.app.id);
      }
    }
    if (leftovers === 0) payload.reconciledAccountIds.push(account.id);
  }
  return payload;
}

export const actionCount = (p: ApplyPayload) =>
  p.creates.length + p.updates.length + p.deletes.length;
