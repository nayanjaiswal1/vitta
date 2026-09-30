import type { AppTx, ApplyPayload, PreviewStatement, StatementTx } from './api';

export type Diff = 'amount' | 'date' | 'type';

export type ReviewItem =
  | { key: string; kind: 'matched'; tx: StatementTx; app: AppTx }
  | { key: string; kind: 'differs'; tx: StatementTx; app: AppTx; diffs: Diff[] }
  | { key: string; kind: 'new'; tx: StatementTx }
  | { key: string; kind: 'missing'; app: AppTx };

export type ActionableItem = Exclude<ReviewItem, { kind: 'matched' }>;

/** The user's edits to one statement's review; everything else is derived. */
export interface ReviewChoices {
  /** Statement row → app transaction id it's linked to, or null to force "no match". */
  links: Record<number, string | null>;
  /** Item key → whether its action is selected; absent means the default for its kind. */
  selected: Record<string, boolean>;
}

export const emptyChoices = (): ReviewChoices => ({ links: {}, selected: {} });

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
  // A transfer's direction depends on which side you look from; don't "correct" it.
  if (app.type !== 'transfer' && app.type !== tx.type) diffs.push('type');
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

  const items: ReviewItem[] = statement.lines.map(({ tx }) => {
    const key = `row:${tx.row}`;
    const app = matchOf.get(tx.row);
    if (!app) return { key, kind: 'new', tx };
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
 */
export function buildApplyPayload(
  statements: { statement: PreviewStatement; choices: ReviewChoices }[],
): ApplyPayload {
  const payload: ApplyPayload = { creates: [], updates: [], deletes: [], reconciledAccountIds: [] };

  for (const { statement, choices } of statements) {
    const account = statement.account;
    if (!account) continue;

    let leftovers = statement.errors.length;
    for (const item of buildItems(statement, choices)) {
      if (item.kind === 'matched') continue;
      if (!isSelected(item, choices)) {
        leftovers++;
        continue;
      }
      if (item.kind === 'new') {
        const { date, description, amount, type, referenceNumber } = item.tx;
        payload.creates.push({
          accountId: account.id,
          date,
          description,
          amount,
          type,
          referenceNumber,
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
