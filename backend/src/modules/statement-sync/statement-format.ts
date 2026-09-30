import * as xlsx from 'xlsx';

/**
 * The one definition of the statement-sync file format. The parser, the downloadable
 * templates and the AI prompt are all derived from here, so they can't drift apart.
 */

export const MAX_STATEMENT_ROWS = 5000;
export const MAX_STATEMENTS = 50;
/** Largest amount accepted from a file; anything bigger is a parsing mistake, not a transaction. */
export const MAX_AMOUNT = 1_000_000_000_000;
const MIN_YEAR = 1900;
/** Dates further ahead than this are treated as typos (e.g. a swapped day/year). */
const MAX_DAYS_AHEAD = 366;

export type StatementTxType = 'income' | 'expense';

/** Account types a file may suggest for an account the app doesn't have yet. */
export const NEW_ACCOUNT_TYPES = ['bank', 'card', 'wallet', 'loan', 'investment', 'other'] as const;
export type NewAccountType = (typeof NEW_ACCOUNT_TYPES)[number];

export interface StatementAccountRef {
  name?: string;
  accountNumberLast4?: string;
  bankName?: string;
  /** Hints used only when the user creates this account from the file. */
  type?: NewAccountType;
  currency?: string;
  openingBalance?: number;
}

export interface StatementTx {
  /** 1-based position in the file, so errors and the UI can point at the source row. */
  row: number;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // always positive
  type: StatementTxType;
  referenceNumber?: string;
  /** Free text, e.g. an invoice's number and items. */
  notes?: string;
}

export interface ParsedStatement {
  account: StatementAccountRef;
  transactions: StatementTx[];
  errors: RowError[];
}

export interface RowError {
  row: number;
  message: string;
}

export class StatementFormatError extends Error {}

/** Excel/CSV columns, in template order. Account columns repeat per row so one sheet can hold many accounts. */
export const SHEET_COLUMNS = [
  'account_name',
  'account_last4',
  'bank_name',
  'date',
  'description',
  'amount',
  'type',
  'reference',
  'notes',
  'account_type',
  'currency',
] as const;

export const JSON_TEMPLATE = {
  statements: [
    {
      account: {
        name: 'HDFC Savings',
        accountNumberLast4: '1234',
        bankName: 'HDFC Bank',
        type: 'bank',
        currency: 'INR',
      },
      transactions: [
        {
          date: '2026-09-01',
          description: 'UPI/SWIGGY/412345678901',
          amount: 349.5,
          type: 'expense',
          referenceNumber: '412345678901',
        },
        { date: '2026-09-03', description: 'SALARY SEP', amount: 85000, type: 'income' },
        {
          date: '2026-09-05',
          description: 'Croma - invoice',
          amount: 12999,
          type: 'expense',
          referenceNumber: 'INV-20931',
          notes: 'Invoice INV-20931: Headphones x1',
        },
      ],
    },
  ],
};

export function buildTemplateWorkbook(): Buffer {
  const example = JSON_TEMPLATE.statements[0];
  const rows = example.transactions.map((tx) => [
    example.account.name,
    example.account.accountNumberLast4,
    example.account.bankName,
    tx.date,
    tx.description,
    tx.amount,
    tx.type,
    tx.referenceNumber ?? '',
    tx.notes ?? '',
    example.account.type,
    example.account.currency,
  ]);
  const book = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(
    book,
    xlsx.utils.aoa_to_sheet([[...SHEET_COLUMNS], ...rows]),
    'Transactions',
  );
  return xlsx.write(book, { type: 'buffer', bookType: 'xlsx' });
}

export function buildPrompt(
  accounts: { name: string; accountNumberLast4?: string | null; bankName?: string | null }[],
): string {
  const accountList = accounts.length
    ? accounts
        .map(
          (a) =>
            `- ${a.name}${a.bankName ? ` (${a.bankName})` : ''}${a.accountNumberLast4 ? `, ending ${a.accountNumberLast4}` : ''}`,
        )
        .join('\n')
    : '- (none yet)';

  return `Convert the attached financial document(s) into JSON for my finance app. They can be any mix of:
bank or credit card statements, invoices, bills, receipts, payment screenshots, UPI/wallet histories, salary slips.

Return ONLY valid JSON (no markdown fences, no comments, no text before or after) with exactly this shape:
${JSON.stringify(JSON_TEMPLATE, null, 2)}

Accounts:
1. One entry in "statements" per account (bank account, card, wallet, loan...). Several documents for the same account go into one entry.
2. account.name: use EXACTLY one of my account names below when the document belongs to it. If it is an account I don't have yet, use a clear new name (e.g. "ICICI Credit Card") — I can create it on import.
3. account.accountNumberLast4: last 4 digits of the account/card number if printed. account.bankName: the bank/issuer if known.
4. account.type (only matters for a new account): one of ${NEW_ACCOUNT_TYPES.map((t) => `"${t}"`).join(', ')} ("card" = credit card).
   account.currency: 3-letter code (e.g. "INR", "USD"). account.openingBalance: the statement's opening balance as a number, if printed (negative if it is an amount owed on a card).

Invoices, bills and receipts:
5. Each invoice/bill/receipt is ONE transaction (its grand total), type "expense" (or "income" for an invoice I issued and got paid).
6. Put it under the account that paid it (a card's last 4 digits, UPI app, bank shown on the receipt). If the payer isn't shown, use account.name "Unassigned" — I'll pick the account.
7. description: the merchant/vendor name. referenceNumber: the invoice/bill/order number. notes: a short summary of the items (e.g. "Headphones x1, Cable x2"), max 300 characters.
8. If the same purchase appears on both a receipt and a statement, include it once — on the statement's account, with the invoice number and notes.

Transactions:
9. date: YYYY-MM-DD (the transaction date, not the posting date if both exist).
10. amount: positive number only, no currency symbol or thousands separators.
11. type: "expense" when money left the account (purchase, debit, fee, interest, EMI, withdrawal, transfer out).
    "income" when money came in (credit, salary, refund, cashback, transfer in, payment received on a credit card).
12. description: as printed. referenceNumber: UPI/UTR/cheque/reference/invoice number if printed, else omit.
13. Include every transaction exactly once. Do NOT include opening/closing balance lines, totals, subtotals, taxes as separate lines, or summary rows.
14. Never invent data: if a value is unreadable, omit that field rather than guess.

My accounts:
${accountList}`;
}

export function parseStatementFile(buffer: Buffer, fileName: string): ParsedStatement[] {
  const ext = fileName.toLowerCase().split('.').pop();
  const statements =
    ext === 'json'
      ? parseJson(buffer)
      : ['xlsx', 'xls', 'csv'].includes(ext ?? '')
        ? parseSheet(buffer)
        : null;
  if (!statements) throw new StatementFormatError('Upload a .json, .xlsx, .xls or .csv file');
  if (!statements.length) throw new StatementFormatError('The file has no statements');

  const rowCount = statements.reduce((n, s) => n + s.transactions.length + s.errors.length, 0);
  if (rowCount > MAX_STATEMENT_ROWS) {
    throw new StatementFormatError(
      `Too many rows (${rowCount}); the limit is ${MAX_STATEMENT_ROWS}`,
    );
  }
  return statements;
}

function parseJson(buffer: Buffer): ParsedStatement[] {
  let data: unknown;
  try {
    data = JSON.parse(buffer.toString('utf8').replace(/^﻿/, ''));
  } catch {
    throw new StatementFormatError('The file is not valid JSON');
  }
  const list = Array.isArray(data) ? data : (data as { statements?: unknown })?.statements;
  if (!Array.isArray(list)) {
    throw new StatementFormatError('Expected a "statements" array at the top level');
  }

  let row = 0;
  return list.map((raw) => {
    const s = (raw ?? {}) as { account?: Record<string, unknown>; transactions?: unknown };
    const statement: ParsedStatement = {
      account: toAccountRef(s.account?.name, s.account?.accountNumberLast4, s.account?.bankName),
      transactions: [],
      errors: [],
    };
    for (const tx of Array.isArray(s.transactions) ? s.transactions : []) {
      row += 1;
      const t = (tx ?? {}) as Record<string, unknown>;
      addRow(statement, row, t.date, t.description, t.amount, t.type, t.referenceNumber);
    }
    return statement;
  });
}

function parseSheet(buffer: Buffer): ParsedStatement[] {
  let book: xlsx.WorkBook;
  try {
    book = xlsx.read(buffer, { type: 'buffer', cellDates: true });
  } catch {
    throw new StatementFormatError('Could not read the spreadsheet');
  }
  const sheet = book.Sheets['Transactions'] ?? book.Sheets[book.SheetNames[0]];
  const records = xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const byAccount = new Map<string, ParsedStatement>();
  records.forEach((record, i) => {
    // Header matching ignores case, spaces and punctuation ("Account Name" == "account_name").
    const r: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) r[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = v;

    const account = toAccountRef(r.accountname, r.accountlast4, r.bankname);
    const key = [account.name, account.accountNumberLast4, account.bankName]
      .join('|')
      .toLowerCase();
    let statement = byAccount.get(key);
    if (!statement) {
      statement = { account, transactions: [], errors: [] };
      byAccount.set(key, statement);
    }
    // +2: 1-based, plus the header row — matches the row number the user sees in Excel.
    addRow(statement, i + 2, r.date, r.description, r.amount, r.type, r.reference);
  });
  return [...byAccount.values()];
}

function toAccountRef(name: unknown, last4: unknown, bank: unknown): StatementAccountRef {
  const digits = str(last4)?.replace(/\D/g, '');
  return {
    name: str(name),
    accountNumberLast4: digits ? digits.slice(-4) : undefined,
    bankName: str(bank),
  };
}

function addRow(
  statement: ParsedStatement,
  row: number,
  rawDate: unknown,
  rawDescription: unknown,
  rawAmount: unknown,
  rawType: unknown,
  rawReference: unknown,
) {
  const date = parseDate(rawDate);
  const signed = parseAmount(rawAmount);
  const typeText = str(rawType)?.toLowerCase();
  // A negative amount with no type is an unambiguous debit; anything else needs a type.
  const type: StatementTxType | undefined =
    typeText === 'income' || typeText === 'credit' || typeText === 'cr'
      ? 'income'
      : typeText === 'expense' || typeText === 'debit' || typeText === 'dr'
        ? 'expense'
        : !typeText && signed !== null && signed < 0
          ? 'expense'
          : undefined;

  const problem = !date
    ? 'date is missing or not YYYY-MM-DD'
    : signed === null || signed === 0
      ? 'amount is missing or zero'
      : !type
        ? 'type must be "income" or "expense"'
        : null;
  if (problem) {
    statement.errors.push({ row, message: problem });
    return;
  }

  statement.transactions.push({
    row,
    date: date!,
    description: (str(rawDescription) ?? '(no description)').slice(0, 500),
    amount: Math.round(Math.abs(signed!) * 100) / 100,
    type: type!,
    referenceNumber: str(rawReference)?.slice(0, 120),
  });
}

function str(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const s = String(value).trim();
  return s || undefined;
}

function parseAmount(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const s = str(value)?.replace(/[^0-9.\-]/g, '');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseDate(value: unknown): string | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    // xlsx builds cell dates in local time; format from local parts so no TZ shift.
    return formatDay(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }
  const s = str(value);
  if (!s) return null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return formatDay(+m[1], +m[2], +m[3]);
  // Day-first, as printed on Indian/UK statements. US month-first dates aren't guessed.
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return formatDay(+m[3], +m[2], +m[1]);
  return null;
}

function formatDay(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}
