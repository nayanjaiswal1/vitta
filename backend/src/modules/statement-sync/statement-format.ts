import * as xlsx from 'xlsx';

/**
 * The one definition of the statement-sync file format. The parser, the downloadable
 * templates and the AI prompt are all derived from here, so they can't drift apart.
 */

export const MAX_STATEMENT_ROWS = 5000;

export type StatementTxType = 'income' | 'expense';

export interface StatementAccountRef {
  name?: string;
  accountNumberLast4?: string;
  bankName?: string;
}

export interface StatementTx {
  /** 1-based position in the file, so errors and the UI can point at the source row. */
  row: number;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // always positive
  type: StatementTxType;
  referenceNumber?: string;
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
] as const;

export const JSON_TEMPLATE = {
  statements: [
    {
      account: { name: 'HDFC Savings', accountNumberLast4: '1234', bankName: 'HDFC Bank' },
      transactions: [
        {
          date: '2026-09-01',
          description: 'UPI/SWIGGY/412345678901',
          amount: 349.5,
          type: 'expense',
          referenceNumber: '412345678901',
        },
        { date: '2026-09-03', description: 'SALARY SEP', amount: 85000, type: 'income' },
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

  return `Convert the attached bank / credit card statement(s) into JSON for my finance app.

Return ONLY valid JSON (no markdown, no comments) with exactly this shape:
${JSON.stringify(JSON_TEMPLATE, null, 2)}

Rules:
1. One entry in "statements" per account. Several statements for the same account go into one entry.
2. account.name: use EXACTLY one of my account names below when the statement belongs to it; otherwise use the account name printed on the statement.
3. account.accountNumberLast4: last 4 digits of the account/card number if printed.
4. date: YYYY-MM-DD (the transaction date, not the posting date if both exist).
5. amount: positive number only, no currency symbol or thousands separators.
6. type: "expense" when money left the account (purchase, debit, fee, interest, EMI, withdrawal, transfer out).
   "income" when money came in (credit, salary, refund, cashback, transfer in, payment received on a credit card).
7. description: as printed on the statement. referenceNumber: UPI/UTR/cheque/reference number if printed, else omit.
8. Include every transaction exactly once. Do NOT include opening/closing balance lines, totals or summary rows.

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
