import type {
  ElsewhereSuggestion,
  AppTx,
  ApplyPayload,
  NewAccountType,
  PreviewStatement,
  StatementTx,
  TransferSuggestion,
} from './api';

/** `items`: the file itemises a transaction that has no line items in the app yet. */
export type Diff = 'amount' | 'date' | 'type' | 'items';

export type ReviewItem =
  | { key: string; kind: 'matched'; tx: StatementTx; app: AppTx }
  | { key: string; kind: 'differs'; tx: StatementTx; app: AppTx; diffs: Diff[] }
  | {
      key: string;
      kind: 'new';
      tx: StatementTx;
      transfer?: Transfer;
      /** One-to-one ledger of the person the money went to / came from. */
      person?: string;
      refund?: boolean;
      billPayment?: boolean;
      /** The line's twin on another account; `move` says whether applying moves it here. */
      elsewhere?: ElsewhereSuggestion;
      move?: boolean;
    }
  | { key: string; kind: 'missing'; app: AppTx };

export type ActionableItem = Exclude<ReviewItem, { kind: 'matched' }>;

/** A new line saved as a transfer with another account (e.g. a card bill paid from the bank). */
export type Transfer = Partial<Pick<TransferSuggestion, 'accountName'>> &
  Pick<TransferSuggestion, 'accountId' | 'existingTransactionId' | 'existingDescription' | 'pair'>;

/** A person the AI named who has no ledger yet is carried as `new:<name>` until apply creates it. */
export const NEW_PERSON_PREFIX = 'new:';

/** What the user filled in for a line that will be added; blank keeps the file's value. */
export interface LineEdit {
  /** The file got the direction wrong (e.g. an AI read a debit as a credit): override it. */
  type?: 'income' | 'expense';
  /** The file's amount was misread: use this one instead (always positive). */
  amount?: number;
  description?: string;
  notes?: string;
  categoryId?: string;
  /** The AI's category path, to be created on apply (no existing category matched). */
  newCategory?: string;
  /** The category came from "Auto-detect" and the user hasn't accepted it yet. Never sent. */
  aiSuggested?: boolean;
}

/** The user's edits to one statement's review; everything else is derived. */
export interface ReviewChoices {
  /** Statement row → app transaction id it's linked to, or null to force "no match". */
  links: Record<number, string | null>;
  /** Item key → whether its action is selected; absent means the default for its kind. */
  selected: Record<string, boolean>;
  /** Statement row → account it's a transfer with, or null for "not a transfer"; absent means
   * the server's suggestion. */
  transfers: Record<number, string | null>;
  /** Statement row → one-to-one ledger of the person it was paid to / received from. */
  people: Record<number, string>;
  /** Statement row → whether to move its twin from another account; absent means yes. */
  moves: Record<number, boolean>;
  /** Statement row → fields filled in for the transaction it adds. */
  edits: Record<number, LineEdit>;
  /** Set when the user chose to create the file's account instead of picking an existing one. */
  newAccount?: { name: string; type: NewAccountType };
}

/** The file's own description of its account, as the starting point for creating it. */
export function newAccountDraft(statement: PreviewStatement): {
  name: string;
  type: NewAccountType;
} {
  const { name, bankName, accountNumberLast4, type } = statement.source;
  const fallback = [bankName, accountNumberLast4 && `••${accountNumberLast4}`]
    .filter(Boolean)
    .join(' ');
  return { name: (name || fallback || 'Imported account').slice(0, 100), type: type ?? 'bank' };
}

/** A statement's lines can be applied: it has an existing account, or one to be created. */
export const hasTarget = (statement: PreviewStatement, choices: ReviewChoices) =>
  !!statement.account || !!choices.newAccount?.name.trim();

export const emptyChoices = (): ReviewChoices => ({
  links: {},
  selected: {},
  transfers: {},
  people: {},
  moves: {},
  edits: {},
});

/** The user's transfer choice for a line, falling back to the server's suggestion. */
function transferFor(
  line: PreviewStatement['lines'][number],
  choices: ReviewChoices,
): Transfer | undefined {
  const chosen = choices.transfers[line.tx.row];
  if (chosen === null || choices.people[line.tx.row]) return undefined;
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
  // Items only fill a gap; a transfer has none and existing items are never overwritten.
  if (tx.items?.length && !app.hasItems && app.kind !== 'transfer') diffs.push('items');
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
    const { type, amount } = choices.edits[line.tx.row] ?? {};
    const tx =
      type || amount !== undefined
        ? { ...line.tx, ...(type && { type }), ...(amount !== undefined && { amount }) }
        : line.tx;
    const key = `row:${tx.row}`;
    const app = matchOf.get(tx.row);
    if (!app) {
      const transfer = transferFor(line, choices);
      const person = choices.people[tx.row];
      const elsewhere = transfer || person ? undefined : line.elsewhere;
      return {
        key,
        kind: 'new',
        tx,
        transfer,
        person,
        refund: !transfer && !person && line.refund,
        billPayment: !transfer && !person && line.billPayment,
        elsewhere,
        move: !!elsewhere && (choices.moves[tx.row] ?? true),
      };
    }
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
  const payload: ApplyPayload = {
    newAccounts: [],
    creates: [],
    updates: [],
    deletes: [],
    balances: [],
    verifiedIds: [],
    reconciledAccountIds: [],
  };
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
    if (!hasTarget(statement, choices)) continue;
    // A new account has no app rows yet, so every line is "new" and it's never reconciled here.
    const newKey = account ? undefined : `new:${index}`;
    const target = account ? { accountId: account.id } : { newAccountKey: newKey };
    if (newKey) {
      const { source } = statement;
      payload.newAccounts.push({
        key: newKey,
        name: choices.newAccount!.name.trim(),
        type: choices.newAccount!.type,
        currency: source.currency,
        bankName: source.bankName,
        accountNumberLast4: source.accountNumberLast4,
        openingBalance: source.openingBalance,
      });
    }

    const { balance } = statement;
    if (balance && (balance.app === null || Math.abs(balance.app - balance.amount) >= 0.005)) {
      payload.balances.push({ ...target, date: balance.date, amount: balance.amount });
    }

    let leftovers = statement.errors.length;
    for (const item of itemsOf.get(index)!) {
      if (item.kind === 'matched') {
        if (account) payload.verifiedIds.push(item.app.id);
        continue;
      }
      if (!isSelected(item, choices)) {
        leftovers++;
        continue;
      }
      if (item.kind === 'new') {
        if (sentBySender(item, account?.id ?? `new:${index}`)) continue;
        const { date, time, description, amount, type, referenceNumber, notes, items } = item.tx;
        const { merchant, location } = item.tx;
        const edit = choices.edits[item.tx.row] ?? {};
        payload.creates.push({
          ...target,
          date,
          time,
          description: edit.description?.trim() || description,
          amount,
          type,
          referenceNumber,
          notes: edit.notes?.trim() || notes,
          // A transfer moves money between accounts; it isn't spending in a category.
          ...(item.move && item.elsewhere && { moveTransactionId: item.elsewhere.transactionId }),
          // Nor is money paid to a person; it's what they owe, tracked in their ledger.
          ...(!item.transfer && !item.person && edit.categoryId && { categoryId: edit.categoryId }),
          ...(!item.transfer &&
            !item.person &&
            !edit.categoryId &&
            edit.newCategory && { categoryName: edit.newCategory }),
          // A person with no ledger yet ("new:<name>"): the server creates it on apply.
          ...(item.person?.startsWith(NEW_PERSON_PREFIX) && {
            personName: item.person.slice(NEW_PERSON_PREFIX.length),
          }),
          // A transfer isn't a purchase, so it carries no line items.
          ...(!item.transfer && !item.person && items?.length && { items }),
          // Where it was bought; a transfer or a person has no shop.
          ...(!item.transfer && !item.person && merchant && { merchant }),
          ...(!item.transfer && !item.person && location && { location }),
          ...(item.person &&
            !item.person.startsWith(NEW_PERSON_PREFIX) && { personGroupId: item.person }),
          ...(item.transfer && {
            ...(item.transfer.accountId.startsWith('new:')
              ? { transferNewAccountKey: item.transfer.accountId }
              : { transferAccountId: item.transfer.accountId }),
            existingTransactionId: item.transfer.existingTransactionId,
          }),
        });
      } else if (item.kind === 'differs') {
        payload.updates.push({
          transactionId: item.app.id,
          ...(item.diffs.includes('amount') && { amount: item.tx.amount }),
          ...(item.diffs.includes('date') && { date: item.tx.date }),
          ...(item.diffs.includes('type') && { type: item.tx.type }),
          ...(item.diffs.includes('items') && { items: item.tx.items }),
        });
      } else {
        payload.deletes.push(item.app.id);
      }
    }
    if (account && leftovers === 0) payload.reconciledAccountIds.push(account.id);
  }
  return payload;
}

export const actionCount = (p: ApplyPayload) =>
  p.creates.length + p.updates.length + p.deletes.length + p.balances.length;
