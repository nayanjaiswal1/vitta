import * as xlsx from 'xlsx';
import { LineItemDraft, MAX_LINE_ITEMS, readLineItems, round2 } from '../transactions/line-items';
import { MONEY_RULES } from '../transactions/money-rules';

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
  /** The balance printed at the end of the statement, on `closingDate`. */
  closingBalance?: number;
  closingDate?: string; // YYYY-MM-DD
}

export interface StatementTx {
  /** 1-based position in the file, so errors and the UI can point at the source row. */
  row: number;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM or HH:MM:SS, when printed
  description: string;
  amount: number; // always positive
  type: StatementTxType;
  referenceNumber?: string;
  /** Free text that isn't an item (items go in `items`). */
  notes?: string;
  /** Invoice/receipt items; saved as the transaction's line items, fitted to `amount`. */
  items?: LineItemDraft[];
}

/** The account's real balance at the end of `date` (after that day's transactions). */
export interface BalanceAnchor {
  date: string; // YYYY-MM-DD
  amount: number;
}

export interface ParsedStatement {
  account: StatementAccountRef;
  transactions: StatementTx[];
  errors: RowError[];
  balance?: BalanceAnchor;
}

export interface RowError {
  row: number;
  message: string;
}

export class StatementFormatError extends Error {}

/** A credit on a card that is the bill being paid (a transfer from a bank), not a refund. */
export const isCardPayment = (description: string) =>
  /\b(paid|payment|bbps|autopay|auto debit|thank you)\b/i.test(description);

/**
 * A bank line that pays a credit card bill (CRED, "credit card bill", BBPS card): a transfer to
 * the card, not spending. CRED Gold/Mint/Jar are investments and stay out.
 */
export const isCardBillPayment = (description: string) =>
  /\bcred\b(?!\s*(gold|mint|jar))/i.test(description) ||
  /\b(credit\s*card|cc)\s*(bill|payment|pmt)\b|\bcard\s*bill\b/i.test(description);

const NOT_A_PERSON =
  /\b(google|amazon|swiggy|zomato|netflix|cred|groww|zerodha|uber|ola|flipkart|paytm|phonepe|upi|credit|debit|ltd|limited|pvt|bank|charges?|gst|interest|salary|emi|mandate|recharge|jio|airtel|neft|imps|rtgs|ach|shop|store|mart|dairy|medical|pharmacy|fuel|petrol)\b/i;

/** The person on a UPI/plain line ("UPI 123/CBIN/Mr RAMKISHOR SO/Paym", "Ramkishor"), else null. */
export function personOf(description: string): string | null {
  const upi = description.match(/^UPI[\s/-]*\d+[\s/]+[A-Za-z]{3,5}[\s/]+([^/]+)/i);
  const name = (upi ? upi[1] : description).replace(/^(mr|mrs|ms|shri|smt)\.?\s+/i, '').trim();
  if (!/^[A-Za-z][A-Za-z .'-]{2,40}$/.test(name) || NOT_A_PERSON.test(name)) return null;
  return name.split(/\s+/).length <= 3 ? name : null;
}

/** Money in on a card that isn't the bill payment: saved as a refund (negative expense). */
export const isCardRefund = (
  accountType: string | undefined,
  tx: { type: string; description: string },
) => accountType === 'card' && tx.type === 'income' && !isCardPayment(tx.description);

/** "Claude.AI (Forex Fee = 23.99, GST @ 18% = 4.32)": the charges breakdown that cards append. */
const CHARGES_SUFFIX =
  /^(.+?)\s*\(([^()]*\b(?:fee|gst|igst|cgst|sgst|tax|markup|forex)\b[^()]*)\)\s*$/i;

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
  'balance',
  'time',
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
        closingBalance: 71651.5,
        closingDate: '2026-09-30',
      },
      transactions: [
        {
          date: '2026-09-01',
          time: '20:14',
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
          items: [
            { description: 'Headphones', quantity: 1, amount: 10999, category: 'Electronics' },
            { description: 'USB cable', quantity: 2, amount: 800, category: 'Electronics' },
            { description: 'GST', amount: 1200, category: 'Taxes' },
          ],
        },
      ],
    },
  ],
};

export function buildTemplateWorkbook(): Buffer {
  const example = JSON_TEMPLATE.statements[0];
  // Running balance per row, ending on the example's closing balance.
  let balance = example.transactions.reduce(
    (b, tx) => b - (tx.type === 'income' ? tx.amount : -tx.amount),
    example.account.closingBalance,
  );
  const rows = example.transactions.map((tx) => [
    example.account.name,
    example.account.accountNumberLast4,
    example.account.bankName,
    tx.date,
    tx.description,
    tx.amount,
    tx.type,
    tx.referenceNumber ?? '',
    '', // notes; itemised invoices need the JSON format
    example.account.type,
    example.account.currency,
    (balance = round2(balance + (tx.type === 'income' ? tx.amount : -tx.amount))),
    (tx as { time?: string }).time ?? '',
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
  categoryNames: string[] = [],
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
   account.closingBalance: the closing/available balance printed on the statement (negative if owed on a card), and account.closingDate: the date it is for (YYYY-MM-DD, usually the statement end date). Omit both if not printed.
   UPI Lite: payments marked "UPI Lite" (in a UPI app history or a UPI Lite statement) are their own entry with account.type "wallet" and account.name "UPI Lite" (or my UPI Lite account's name below), even though the linked bank's account number is printed on them. Only the bank's "UPI Lite load / add money / top-up" line stays on the bank account.

Invoices, bills and receipts:
5. Each invoice/bill/receipt is ONE transaction (its grand total), type "expense" (or "income" for an invoice I issued and got paid).
6. Put it under the account that paid it (a card's last 4 digits, UPI app, bank shown on the receipt). If the payer isn't shown, use account.name "Unassigned" — I'll pick the account.
7. description: the merchant/vendor name. referenceNumber: the invoice/bill/order number.
8. items: every line of the invoice as { description, quantity, amount (the line total), category }. Put taxes, delivery and service charges as their own items. Do NOT describe items in notes.
   category: EXACTLY one of my categories below that fits the item best; omit it if none fits. Different items of one invoice can have different categories.
9. If the same purchase appears on both a receipt and a statement, include it once — on the statement's account, with the invoice number and items.

Transactions:
10. date: YYYY-MM-DD (the transaction date, not the posting date if both exist). time: HH:MM (24-hour) if the line prints a time, else omit.
11. amount: positive number only, no currency symbol or thousands separators.
12. type: "expense" when money left the account (purchase, debit, fee, interest, EMI, withdrawal, transfer out).
    "income" when money came in (credit, salary, refund, cashback, transfer in, payment received on a credit card).
    The app turns these into transfers/refunds itself, so keep the words that tell them apart:
    - A credit card bill payment: keep "Paid via UPI" / "BBPS" / "Payment received" in the description, on the card (income) and on the bank (expense, e.g. "Credit card bill payment").
    - A bank line that pays a credit card bill, including through CRED ("CRED", "CRED Club", "UPI to CRED"), is the bank side of that bill: type "expense", description "Credit card bill payment" plus the card name if printed (e.g. "Credit card bill payment - ICICI 7005 via CRED"). Never describe it as just "CRED" and never as CRED Gold/Mint. Only "CRED Gold" / "CRED Mint" / "Jar" are investments.
    - A payment to or from a person (a UPI line naming an individual, not a shop): description = just the person's name, e.g. "Ramkishor" (drop the UPI id, bank code and "Mr/Mrs"), type "income" if money came in and "expense" if it went out — read it from the debit/credit column or the balance change, never guess. Use the same spelling for the same person on every line.
    - Money put into an investment (SIP, mutual fund, stocks/broker, FD/RD, PPF, NPS, gold): description = the platform or fund (e.g. "Zerodha", "HDFC MF SIP", "SBI FD") so it can be moved to that investment account.
    - A dividend or interest credit: type "income", description = who paid it (e.g. "ITC dividend", "SBI FD interest").
    - A refund, cashback or cancelled order: description = the SAME merchant name as the purchase (e.g. "Meesho"), type "income". Never merge it into or net it against the purchase.
13. ${MONEY_RULES.fees} ${MONEY_RULES.merchants} referenceNumber: UPI/UTR/cheque/reference/invoice number if printed, else omit.
14. Include every transaction exactly once. Do NOT add opening/closing balance lines, totals, subtotals or summary rows as transactions, and never split one invoice into several transactions (its lines go in items).
15. Never invent data: if a value is unreadable, omit that field rather than guess.

My accounts:
${accountList}

My categories: ${categoryNames.length ? categoryNames.join(', ') : '(none yet — omit category)'}`;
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
  if (statements.length > MAX_STATEMENTS) {
    throw new StatementFormatError(
      `Too many accounts (${statements.length}); the limit is ${MAX_STATEMENTS} per file`,
    );
  }

  const rowCount = statements.reduce((n, s) => n + s.transactions.length + s.errors.length, 0);
  if (rowCount > MAX_STATEMENT_ROWS) {
    throw new StatementFormatError(
      `Too many rows (${rowCount}); the limit is ${MAX_STATEMENT_ROWS}`,
    );
  }
  for (const statement of statements) {
    flagRepeatedReferences(statement);
    statement.balance = balanceAnchor(statement);
  }
  return statements;
}

/**
 * AI replies often wrap the JSON in a ```json fence or add a sentence around it, so the JSON
 * is taken from the first `{`/`[` to the last `}`/`]`.
 */
export function extractJson(text: string): unknown {
  const clean = text.replace(/^﻿/, '').trim();
  try {
    return JSON.parse(clean);
  } catch {
    const start = clean.search(/[[{]/);
    const end = Math.max(clean.lastIndexOf('}'), clean.lastIndexOf(']'));
    if (start < 0 || end <= start) throw new StatementFormatError('The file is not valid JSON');
    try {
      return JSON.parse(clean.slice(start, end + 1));
    } catch {
      throw new StatementFormatError('The file is not valid JSON');
    }
  }
}

function parseJson(buffer: Buffer): ParsedStatement[] {
  const data = extractJson(buffer.toString('utf8'));
  // Accept {statements: [...]}, a bare array of statements, or a single statement object.
  const list = Array.isArray(data)
    ? data
    : isObject(data) && Array.isArray(data.statements)
      ? data.statements
      : isObject(data) && Array.isArray(data.transactions)
        ? [data]
        : null;
  if (!list) {
    throw new StatementFormatError('Expected a "statements" array at the top level');
  }

  let row = 0;
  return list.map((raw, index) => {
    const s = isObject(raw) ? raw : {};
    const a = isObject(s.account) ? s.account : {};
    const statement: ParsedStatement = {
      account: {
        ...toAccountRef(
          a.name,
          a.accountNumberLast4,
          a.bankName,
          a.type,
          a.currency,
          a.openingBalance,
        ),
        ...closing(a.closingBalance, a.closingDate),
      },
      transactions: [],
      errors: [],
    };
    if (!Array.isArray(s.transactions)) {
      statement.errors.push({ row: 0, message: `Statement ${index + 1} has no transactions list` });
      return statement;
    }
    for (const tx of s.transactions) {
      row += 1;
      if (!isObject(tx)) {
        statement.errors.push({ row, message: 'not a transaction object' });
        continue;
      }
      addRow(statement, row, {
        date: tx.date,
        time: tx.time,
        description: tx.description,
        amount: tx.amount,
        type: tx.type,
        reference: tx.referenceNumber,
        notes: tx.notes,
        items: tx.items,
      });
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
  if (!sheet) throw new StatementFormatError('The spreadsheet has no sheets');
  const records = xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const byAccount = new Map<string, ParsedStatement>();
  records.forEach((record, i) => {
    // Header matching ignores case, spaces and punctuation ("Account Name" == "account_name").
    const r: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) r[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = v;

    const account = toAccountRef(
      r.accountname,
      r.accountlast4,
      r.bankname,
      r.accounttype,
      r.currency,
      undefined,
    );
    const key = [account.name, account.accountNumberLast4, account.bankName]
      .join('|')
      .toLowerCase();
    let statement = byAccount.get(key);
    if (!statement) {
      statement = { account, transactions: [], errors: [] };
      byAccount.set(key, statement);
    }
    // Bank exports often split money into debit/credit (withdrawal/deposit) columns.
    const debit = str(r.debit ?? r.withdrawal);
    const credit = str(r.credit ?? r.deposit);
    const split = !str(r.amount) && (debit || credit);
    // +2: 1-based, plus the header row — matches the row number the user sees in Excel.
    addRow(statement, i + 2, {
      date: r.date,
      time: r.time,
      description: r.description ?? r.narration,
      amount: split ? (debit ?? credit) : r.amount,
      type: split ? (debit ? 'expense' : 'income') : r.type,
      reference: r.reference ?? r.referencenumber,
      notes: r.notes,
    });
    // A running "balance" column: the latest dated row's balance is the closing balance
    // (on a tie, the later row — exports list a day's lines in order).
    const end = closing(r.balance, r.date);
    if (end.closingDate && !(end.closingDate < (statement.account.closingDate ?? ''))) {
      Object.assign(statement.account, end);
    }
  });
  return [...byAccount.values()];
}

function toAccountRef(
  name: unknown,
  last4: unknown,
  bank: unknown,
  type: unknown,
  currency: unknown,
  openingBalance: unknown,
): StatementAccountRef {
  const digits = str(last4)?.replace(/\D/g, '');
  const typeText = str(type)
    ?.toLowerCase()
    .replace(/[^a-z]/g, '');
  const accountType = typeText?.includes('card')
    ? 'card'
    : NEW_ACCOUNT_TYPES.find((t) => t === typeText);
  const code = str(currency)?.toUpperCase();
  const opening = parseAmount(openingBalance);
  return {
    name: text(name, 100),
    accountNumberLast4: digits ? digits.slice(-4) : undefined,
    bankName: text(bank, 100),
    ...(accountType && { type: accountType }),
    ...(code && /^[A-Z]{3}$/.test(code) && { currency: code }),
    ...(opening !== null && Math.abs(opening) < MAX_AMOUNT && { openingBalance: round2(opening) }),
  };
}

/** A closing balance and, when readable, its date. */
function closing(
  balance: unknown,
  date: unknown,
): Pick<StatementAccountRef, 'closingBalance' | 'closingDate'> {
  const amount = parseAmount(balance);
  const day = parseDate(date);
  return amount !== null && Math.abs(amount) < MAX_AMOUNT
    ? { closingBalance: round2(amount), ...(day && { closingDate: day }) }
    : {};
}

/**
 * The statement's known balance: its closing balance (on its date, else its last line's), else
 * its opening balance as of the day before its first line (nothing happened in between, or it
 * would be a line).
 */
function balanceAnchor({ account, transactions }: ParsedStatement): BalanceAnchor | undefined {
  const days = transactions.map((tx) => tx.date).sort();
  const closingDate = account.closingDate ?? days[days.length - 1];
  if (account.closingBalance !== undefined && closingDate) {
    return { date: closingDate, amount: account.closingBalance };
  }
  if (account.openingBalance === undefined || !days.length) return undefined;
  const before = new Date(`${days[0]}T00:00:00Z`);
  before.setUTCDate(before.getUTCDate() - 1);
  return { date: before.toISOString().slice(0, 10), amount: account.openingBalance };
}

const INCOME_WORDS = new Set(['income', 'credit', 'cr', 'deposit', 'refund', 'cashback']);
const EXPENSE_WORDS = new Set(['expense', 'debit', 'dr', 'withdrawal', 'payment', 'purchase']);

function addRow(
  statement: ParsedStatement,
  row: number,
  raw: Record<'date' | 'description' | 'amount' | 'type' | 'reference' | 'notes', unknown> & {
    time?: unknown;
    items?: unknown;
  },
) {
  const date = parseDate(raw.date);
  // A time column, else one printed with the date ("28/11/2026 14:32").
  const time = parseTime(raw.time) ?? parseTime(raw.date);
  const signed = parseAmount(raw.amount);
  const typeText = str(raw.type)?.toLowerCase();
  // A negative amount with no type is an unambiguous debit; anything else needs a type.
  const type: StatementTxType | undefined =
    typeText && INCOME_WORDS.has(typeText)
      ? 'income'
      : typeText && EXPENSE_WORDS.has(typeText)
        ? 'expense'
        : !typeText && signed !== null && signed < 0
          ? 'expense'
          : undefined;

  const problem = !date
    ? 'date is missing, not YYYY-MM-DD, or implausible'
    : signed === null || signed === 0
      ? 'amount is missing, zero or not a number'
      : Math.abs(signed) >= MAX_AMOUNT
        ? 'amount is too large'
        : !type
          ? 'type must be "income" or "expense"'
          : itemsProblem(raw.items);
  if (problem) {
    statement.errors.push({ row, message: problem });
    return;
  }

  statement.transactions.push({
    row,
    date: date!,
    ...(time && { time }),
    ...splitCharges(text(raw.description, 500) ?? '(no description)', text(raw.notes, 1000)),
    amount: round2(Math.abs(signed!)),
    type: type!,
    referenceNumber: text(raw.reference, 120),
    ...(Array.isArray(raw.items) && raw.items.length && { items: readLineItems(raw.items) }),
  });
}

/** Moves a card's appended charges breakdown out of the description into notes. */
function splitCharges(description: string, notes: string | undefined) {
  const m = CHARGES_SUFFIX.exec(description);
  if (!m) return { description, notes };
  return { description: m[1], notes: [m[2], notes].filter(Boolean).join('\n') };
}

/** Items are all-or-nothing: one unusable item rejects the row rather than skewing the split. */
function itemsProblem(items: unknown): string | null {
  if (items === undefined || items === null) return null;
  if (!Array.isArray(items)) return '"items" must be a list';
  if (items.length > MAX_LINE_ITEMS) return `more than ${MAX_LINE_ITEMS} items`;
  const usable = readLineItems(items).length;
  return usable === items.length
    ? null
    : `${items.length - usable} item(s) have no amount — each item needs a positive amount`;
}

/** Two lines of one account with the same reference, amount and direction are one line listed twice. */
function flagRepeatedReferences(statement: ParsedStatement) {
  const seen = new Map<string, number>();
  statement.transactions = statement.transactions.filter((tx) => {
    if (!tx.referenceNumber) return true;
    const key = `${tx.referenceNumber}|${tx.amount}|${tx.type}`;
    const first = seen.get(key);
    if (first === undefined) {
      seen.set(key, tx.row);
      return true;
    }
    statement.errors.push({ row: tx.row, message: `repeats row ${first} (same reference)` });
    return false;
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function str(value: unknown): string | undefined {
  if (value === null || value === undefined || typeof value === 'object') return undefined;
  const s = String(value).trim();
  return s || undefined;
}

/** A display string: control characters removed, whitespace collapsed, length capped. */
function text(value: unknown, max: number): string | undefined {
  const s = str(value)
    // eslint-disable-next-line no-control-regex
    ?.replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s ? s.slice(0, max) : undefined;
}

export function parseAmount(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const s = str(value);
  if (!s) return null;
  // "(1,250.00)" is how accounting exports write a negative; "1,250.00 Dr" is a debit.
  const negative = /^\(.*\)$/.test(s) || s.startsWith('-') || /dr\.?$/i.test(s);
  const digits = s.replace(/[^0-9.]/g, '');
  if (!digits || digits.split('.').length > 2) return null;
  const n = Number(digits);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

export function parseDate(value: unknown): string | null {
  let day: string | null = null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    // xlsx builds cell dates in local time; format from local parts so no TZ shift.
    day = formatDay(value.getFullYear(), value.getMonth() + 1, value.getDate());
  } else {
    const s = str(value);
    if (!s) return null;
    const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    // Day-first, as printed on Indian/UK statements. US month-first dates aren't guessed.
    const dayFirst = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[\sT,]|$)/);
    if (iso) day = formatDay(+iso[1], +iso[2], +iso[3]);
    else if (dayFirst) day = formatDay(+dayFirst[3], +dayFirst[2], +dayFirst[1]);
  }
  if (!day) return null;
  const latest = new Date(Date.now() + MAX_DAYS_AHEAD * 86_400_000).toISOString().slice(0, 10);
  return day >= `${MIN_YEAR}-01-01` && day <= latest ? day : null;
}

/** "14:32", "2:32 PM", "14:32:05", or the time part of a date-time; null when there is none. */
export function parseTime(value: unknown): string | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const [h, m, s] = [value.getHours(), value.getMinutes(), value.getSeconds()];
    // An xlsx date cell without a time is local midnight: that's "no time", not 00:00.
    return h || m || s ? formatTime(h, m, s) : null;
  }
  const match = str(value)?.match(/(?:^|[\sT,])(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?/i);
  if (!match) return null;
  let h = +match[1];
  const meridiem = match[4]?.[0].toLowerCase();
  if (meridiem && (h < 1 || h > 12)) return null;
  if (meridiem === 'p' && h < 12) h += 12;
  if (meridiem === 'a' && h === 12) h = 0;
  return formatTime(h, +match[2], match[3] ? +match[3] : 0);
}

function formatTime(h: number, m: number, s: number): string | null {
  if (h > 23 || m > 59 || s > 59) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return s ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}`;
}

function formatDay(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}
