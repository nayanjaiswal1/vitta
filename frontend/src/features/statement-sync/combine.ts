import type { DocumentUpload, ExtractedStatement, StatementItem, StatementTxType } from './api';

/** Where an invoice whose payer isn't shown goes (the AI prompt uses the same name). */
export const UNASSIGNED = 'Unassigned';
/** An invoice and its payment on a statement can be a few days apart. */
const INVOICE_WINDOW_DAYS = 3;

export type AccountHints = ExtractedStatement['account'];

/** One line of the combined data, editable before it's compared with the app. */
export interface CombinedRow {
  id: string;
  /** The files it was read from (more than one when duplicates were merged). */
  sources: string[];
  account: string;
  date: string;
  description: string;
  amount: number;
  type: StatementTxType;
  referenceNumber?: string;
  notes?: string;
  items?: StatementItem[];
  merchant?: string;
  location?: string;
}

export interface Combined {
  rows: CombinedRow[];
  /** Account name → what the files say about it (bank, last 4, closing balance...). */
  accounts: Record<string, AccountHints>;
  /** Lines found in more than one file, kept once. */
  merged: number;
  /** Invoices folded into the statement line that paid them. */
  folded: number;
}

const norm = (s?: string) => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const sameAmount = (a: number, b: number) => Math.abs(a - b) < 0.005;
const daysApart = (a: string, b: string) =>
  Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 86_400_000;

/** Fills what `into` lacks from `from`; never overwrites. */
function fill(into: CombinedRow, from: CombinedRow) {
  into.referenceNumber ??= from.referenceNumber;
  into.notes ??= from.notes;
  into.merchant ??= from.merchant;
  into.location ??= from.location;
  if (!into.items?.length && from.items?.length) into.items = from.items;
  into.sources = [...new Set([...into.sources, ...from.sources])];
}

/**
 * Combines every file's extraction into one list: one account per last-4/name, a line that
 * appears in several files (overlapping statements) kept once, and an invoice folded into the
 * statement line that paid it (same amount, within a few days) so the purchase is ONE expense
 * with the invoice's items. Lines from the same file are never merged — two equal coffees on
 * one statement are two coffees.
 */
export function combineUploads(uploads: Pick<DocumentUpload, 'fileName' | 'statements'>[]) {
  const accounts: Record<string, AccountHints> = {};
  const nameByKey = new Map<string, string>();
  const accountName = (a: AccountHints) => {
    // A wallet (UPI Lite) prints its linked bank's number, so only its name tells them apart.
    const last4 = a.type !== 'wallet' && a.accountNumberLast4;
    const keys = [last4 && `#${last4}`, norm(a.name)].filter(Boolean) as string[];
    const name =
      keys.map((k) => nameByKey.get(k)).find(Boolean) ??
      (a.name?.trim() || (a.accountNumberLast4 ? `Account ${a.accountNumberLast4}` : UNASSIGNED));
    for (const k of keys) nameByKey.set(k, name);
    const known = accounts[name];
    const hints: Record<string, unknown> = { ...known, name };
    for (const [k, v] of Object.entries(a)) hints[k] ??= v;
    // The latest closing balance wins.
    if (a.closingDate && a.closingDate > (known?.closingDate ?? '')) {
      Object.assign(hints, { closingBalance: a.closingBalance, closingDate: a.closingDate });
    }
    accounts[name] = hints as AccountHints;
    return name;
  };

  const rows: CombinedRow[] = [];
  let merged = 0;
  uploads.forEach((upload, u) => {
    upload.statements.forEach((statement, s) => {
      const account = accountName(statement.account);
      statement.transactions.forEach((tx, t) => {
        const row: CombinedRow = {
          id: `${u}-${s}-${t}`,
          sources: [upload.fileName],
          account,
          date: tx.date,
          description: tx.description,
          amount: tx.amount,
          type: tx.type,
          referenceNumber: tx.referenceNumber,
          notes: tx.notes,
          items: tx.items,
          merchant: tx.merchant,
          location: tx.location,
        };
        const twin = rows.find(
          (r) =>
            !r.sources.includes(upload.fileName) &&
            r.account === account &&
            r.date === row.date &&
            r.type === row.type &&
            sameAmount(r.amount, row.amount) &&
            (r.referenceNumber && row.referenceNumber
              ? r.referenceNumber === row.referenceNumber
              : norm(r.description) === norm(row.description)),
        );
        if (twin) {
          fill(twin, row);
          merged++;
        } else rows.push(row);
      });
    });
  });

  // ponytail: O(invoices × rows) scan; fine for a few thousand lines.
  let folded = 0;
  for (const invoice of rows.filter((r) => r.items?.length)) {
    const candidates = rows.filter(
      (r) =>
        r !== invoice &&
        !r.items?.length &&
        r.type === invoice.type &&
        sameAmount(r.amount, invoice.amount) &&
        !r.sources.some((f) => invoice.sources.includes(f)) &&
        daysApart(r.date, invoice.date) <= INVOICE_WINDOW_DAYS,
    );
    const target = candidates.find((r) => r.account !== UNASSIGNED) ?? candidates[0];
    if (!target) continue;
    fill(target, invoice);
    target.notes = [target.notes, `Invoice: ${invoice.description}`]
      .filter((n, i, all) => n && all.indexOf(n) === i)
      .join(' · ');
    rows.splice(rows.indexOf(invoice), 1);
    folded++;
  }

  return { rows, accounts, merged, folded } satisfies Combined;
}

/** The combined rows as a statement-sync JSON file, for the regular compare → apply flow. */
export function toStatementFile(rows: CombinedRow[], accounts: Record<string, AccountHints>) {
  const byAccount = new Map<string, CombinedRow[]>();
  for (const r of rows) byAccount.set(r.account, [...(byAccount.get(r.account) ?? []), r]);
  return {
    statements: [...byAccount].map(([name, list]) => ({
      account: { ...accounts[name], name },
      transactions: list.map(
        ({
          date,
          description,
          amount,
          type,
          referenceNumber,
          notes,
          items,
          merchant,
          location,
        }) => ({
          date,
          description,
          amount,
          type,
          referenceNumber,
          notes,
          items,
          merchant,
          location,
        }),
      ),
    })),
  };
}

/** The prompt for "AI clean up": the combined rows (with ids) and what to fix. */
export function buildCleanupPrompt(rows: CombinedRow[], moneyRules: string) {
  const data = toStatementFile(rows, {});
  let i = 0;
  for (const s of data.statements) {
    for (const tx of s.transactions) Object.assign(tx, { id: rows[i++].id });
  }
  return `These transactions were extracted by AI from several bank/card statements, invoices and receipts. Clean them up before they are imported:
1. Remove duplicates: the same transaction read from two overlapping documents. Keep one.
2. An invoice/receipt that is the same purchase as a statement line (same amount, a few days apart): keep ONE transaction — the statement line (its account, date and description) — with the invoice's "items", "referenceNumber", "merchant" and "location" added.
3. Remove lines that are not transactions: opening/closing balances, totals, subtotals, summaries.
4. Fix "type" ("expense" = money out, "income" = money in) only where the line clearly says otherwise.
5. A line under account "${UNASSIGNED}" whose payment is visible on another account's statement: move it there.
6. Never change a statement line's description, never invent transactions, keep every other line as it is, and keep each line's "id" (a merged line keeps the id of the line you kept).
${moneyRules}

Reply with ONLY JSON: {"statements": [same shape as below], "changes": ["one short sentence per change you made"]}.

${JSON.stringify(data)}`;
}

/** Reads the cleanup reply back into rows; sources carry over by id. */
export function parseCleanupReply(reply: string, before: CombinedRow[]) {
  const start = reply.indexOf('{');
  const data = JSON.parse(reply.slice(start, reply.lastIndexOf('}') + 1));
  if (!Array.isArray(data?.statements)) throw new Error('The AI reply has no "statements" list');
  const byId = new Map(before.map((r) => [r.id, r]));
  const rows: CombinedRow[] = [];
  data.statements.forEach((s: any, si: number) =>
    (Array.isArray(s?.transactions) ? s.transactions : []).forEach((tx: any, ti: number) => {
      const amount = Math.abs(Number(tx?.amount));
      if (!tx?.date || !Number.isFinite(amount)) return;
      const old = byId.get(String(tx.id));
      rows.push({
        id: old?.id ?? `ai-${si}-${ti}`,
        sources: old?.sources ?? ['AI clean up'],
        account: String(s.account?.name || UNASSIGNED),
        date: String(tx.date).slice(0, 10),
        description: String(tx.description ?? old?.description ?? ''),
        amount,
        type: tx.type === 'income' ? 'income' : 'expense',
        referenceNumber: tx.referenceNumber ?? undefined,
        notes: tx.notes ?? undefined,
        items: Array.isArray(tx.items) ? tx.items : old?.items,
        merchant: tx.merchant ?? old?.merchant,
        location: tx.location ?? old?.location,
      });
    }),
  );
  const changes: string[] = Array.isArray(data.changes) ? data.changes.map(String) : [];
  return { rows, changes };
}

/** A combined row as the editable grid shows it ("+" before an amount = money in). */
export type GridRow = Record<string, unknown>;

export function toGridRows(rows: CombinedRow[]): GridRow[] {
  return [...rows]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({
      id: r.id,
      date: r.date,
      description: r.description,
      account: r.account,
      amount: `${r.type === 'income' ? '+' : ''}${r.amount}`,
      ref: r.referenceNumber ?? '',
      notes: r.notes ?? '',
      items: r.items?.length ? String(r.items.length) : '',
      from: r.sources.join(', '),
    }));
}

/**
 * Reads the grid back (its `rowKey` is `id`, so added and duplicated rows come without one).
 * The grid edits its row objects in place, so a new row gets its id written onto it. Blank
 * rows are skipped, and a cell whose column was deleted keeps the line's old value.
 */
export function fromGridRows(grid: GridRow[], before: CombinedRow[]): CombinedRow[] {
  const byId = new Map(before.map((r) => [r.id, r]));
  return grid.flatMap((g, i) => {
    const has = (k: string) => k in g;
    const cell = (k: string) => String(g[k] ?? '').trim();
    if (!cell('description') && !cell('amount')) return [];
    g.id ??= `grid-${Date.now()}-${i}`;
    const old = byId.get(String(g.id));
    const amountText = has('amount') ? cell('amount') : '';
    const amount = Math.abs(Number(amountText.replace(/[+,\s]/g, '')));
    return [
      {
        id: String(g.id),
        sources: old?.sources ?? ['Added here'],
        date: has('date') ? cell('date') : (old?.date ?? ''),
        description: has('description') ? cell('description') : (old?.description ?? ''),
        account: (has('account') ? cell('account') : old?.account) || UNASSIGNED,
        amount: amountText ? amount : (old?.amount ?? NaN),
        type: amountText
          ? amountText.startsWith('+')
            ? 'income'
            : 'expense'
          : (old?.type ?? 'expense'),
        referenceNumber: (has('ref') ? cell('ref') : old?.referenceNumber) || undefined,
        notes: (has('notes') ? cell('notes') : old?.notes) || undefined,
        items: old?.items,
        merchant: old?.merchant,
        location: old?.location,
      },
    ];
  });
}
