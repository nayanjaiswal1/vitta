import * as xlsx from 'xlsx';
import { enrichStatements } from './statement-enrich';
import { LineItemDraft, MAX_LINE_ITEMS, readLineItems, round2 } from '../transactions/line-items';
import { ITEM_ICON_VOCABULARY } from '../ai/dto/ai.dto';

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
  /** The AI's category as a path ("Parent > Child"); matched to the user's categories by the server. */
  category?: string;
  /** The user's category this path matched, when it matched one; unmatched paths are created on apply. */
  categoryId?: string;
  /** The individual on the other side of a person-to-person payment. */
  counterparty?: string;
  /** lent / borrowed / repaid_to_me / repaid_by_me / gift_or_expense / unknown. */
  kind?: string;
  /** Free text that isn't an item (items go in `items`). */
  notes?: string;
  /** Invoice/receipt items; saved as the transaction's line items, fitted to `amount`. */
  items?: LineItemDraft[];
  /** The shop/app paid (saved as the merchant); `description` stays the statement's wording. */
  merchant?: string;
  /** Where it was bought (store branch, area, city), when printed. */
  location?: string;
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
 * A bank line that pays a credit card bill ("credit card bill", BBPS card): a transfer to the
 * card, not spending. Which platform it went through is irrelevant; the AI words the line.
 */
export const isCardBillPayment = (description: string) =>
  /\b(credit\s*card|cc)\s*(bill|payment|pmt)\b|\bcard\s*bill\b/i.test(description);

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
        openingBalance: 40000,
        closingBalance: 71651.5,
        closingDate: '2026-09-30',
      },
      transactions: [
        {
          date: '2026-09-01',
          time: '20:14',
          description: 'Swiggy',
          amount: 349.5,
          type: 'expense',
          referenceNumber: '412345678901',
          category: 'Food & Dining > Restaurants',
        },
        {
          date: '2026-09-03',
          description: 'Acme Technologies salary',
          amount: 85000,
          type: 'income',
          category: 'Salary',
        },
        {
          date: '2026-09-10',
          description: 'Asha Verma',
          amount: 15000,
          type: 'expense',
          counterparty: 'Asha Verma',
          kind: 'lent',
          referenceNumber: '400000000001',
        },
        {
          date: '2026-09-05',
          description: 'Croma',
          merchant: 'Croma',
          location: 'Phoenix Marketcity, Pune',
          amount: 12999,
          type: 'expense',
          referenceNumber: 'INV-20931',
          items: [
            {
              description: 'Headphones',
              product: 'Sony WH-1000XM5 Headphones',
              quantity: 1,
              amount: 10999,
              category: 'Electronics',
              icon: 'Headphones',
              repeat: 'once',
            },
            {
              description: 'USB cable',
              product: 'boAt USB-C Cable 1m',
              quantity: 2,
              unit: '1 m',
              amount: 800,
              category: 'Electronics',
              icon: 'Cable',
              repeat: 'regular',
            },
            { description: 'GST', amount: 1200, category: 'Taxes', repeat: 'charge' },
          ],
        },
      ],
    },
  ],
  people: [{ name: 'Asha Verma', net: 10000, note: 'I lent 15000, they repaid 5000' }],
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

const PRODUCTS_SLOT = '<PRODUCTS>';
/** Products already on file, offered so the AI reuses their spelling; the newest first. */
const MAX_PROMPT_PRODUCTS = 150;

/** `products`: the user's known product names, so the same item is named the same way again. */
export function buildPrompt(products: string[] = []): string {
  const known = products.slice(0, MAX_PROMPT_PRODUCTS);
  return buildPromptTemplate().replace(
    PRODUCTS_SLOT,
    known.length
      ? ` Products already on file (reuse the exact name when it is the same item): ${known.map((p) => JSON.stringify(p)).join(', ')}.`
      : '',
  );
}

function buildPromptTemplate(): string {
  return `Convert the attached financial document(s) (bank/card statements, invoices, bills, receipts, payment screenshots, UPI/wallet histories, salary slips) into JSON for my finance app. Password for protected files: <PASSWORD>

Return ONLY valid JSON (no fences, comments or other text), exactly this shape:
${JSON.stringify(JSON_TEMPLATE)}

ACCOUNTS
1. One "statements" entry per account (bank, card, wallet, loan...); several documents of one account go in one entry.
2. account.name: the account as the document names it, e.g. "HDFC Savings", "ICICI Credit Card" (bank + kind, no account numbers). My app matches it to my existing accounts (by name, last 4 digits and bank) or creates it, so give accountNumberLast4 and bankName whenever printed and use the same name for the same account everywhere.
3. type (matters for new accounts): ${NEW_ACCOUNT_TYPES.join('|')} (card = credit card). currency: 3-letter code. openingBalance, closingBalance (negative if owed on a card), closingDate (YYYY-MM-DD, usually statement end): only if printed.
4. UPI Lite: payments marked "UPI Lite", and small UPI-app payments that appear in the UPI app history but NOT in the linked bank's statement, go in their own wallet entry named "UPI Lite". Only the bank's "UPI Lite load/add money/top-up" line stays on the bank account (description "UPI Lite load"). Don't comment on it; just do it.

INVOICES, BILLS, RECEIPTS
5. Each is ONE transaction (grand total), type "expense" ("income" for an invoice I issued and got paid), under the account that paid it (card last 4, UPI app, bank shown); payer not shown → account "Unassigned".
6. description = merchant/vendor; referenceNumber = invoice/bill/order number.
7. items: every line as {description, product, quantity, unit, amount (line total), category, icon, repeat}; taxes, delivery, service charges are their own items; category per item (may differ).
 - description: the line as printed.
 - product: the item's clean, stable name — brand + product + size when known ("Amul Taaza Milk 1L", "Surf Excel Matic 1kg"); the SAME spelling every time the same thing is bought, at any shop.${PRODUCTS_SLOT} Omit for taxes/fees.
 - quantity: how many were bought (number; 1 if not printed). unit: the pack size or measure if printed ("1 L", "500 g", "1 kg", "1 pc"). amount is the line TOTAL, not the unit price.
 - icon: the one best match from: ${ITEM_ICON_VOCABULARY.join(', ')}. Omit if none fits.
 - repeat: "regular" = bought again and again (groceries, milk, toiletries, medicines, pet food, refills, fuel, cables/batteries); "once" = a one-off purchase (electronics, appliances, furniture, clothes, tickets); "charge" = not a product (tax, GST, delivery, packaging, service charge, tip, discount line).
8. Same purchase on a receipt and a statement: include once, on the statement's account, with invoice number and items.
8a. For any purchase (receipt, invoice or statement line): "merchant" = the shop or app paid, as people know it ("DMart", "Zepto", "Apollo Pharmacy"); "location" = where it was bought (store branch/area, city) only if printed. Omit both for transfers, salary, people and bank charges.

TRANSACTIONS
9. date YYYY-MM-DD (transaction date, not posting date); time HH:MM 24h only if printed; amount positive number, no symbols/separators.
10. type "expense" = money left (purchase, debit, fee, interest, EMI, withdrawal, transfer out); "income" = money came in (credit, salary, refund, cashback, transfer in, card payment received). Read direction from the debit/credit column or balance change; never guess. The app derives transfers/refunds itself, so keep the telling words:
 - One app/platform (a card-bill app, UPI app, broker, wallet) can do several different things: classify EACH line by what it actually paid, never by the platform name. Paying a credit card bill, shopping, and investing through the same app are three different kinds of line.
 - Card bill payment: card side (income) keeps "Paid via UPI"/"BBPS"/"Payment received"; bank side (expense) = "Credit card bill payment - <card name last4>" (add "via <app>" if shown). It is not a purchase and not income.
 - Shopping/purchases made through an app: the merchant or item bought, with a spending category.
 - Investments made through an app (gold, mutual funds, FD): description = the product/fund, category-free, never mixed with bills or shopping.
 - Investment (SIP, mutual fund, broker, FD/RD, PPF, NPS, gold): description = platform/fund ("Groww", "Zerodha", "HDFC MF SIP", "SBI FD").
 - Dividend/interest credit: income, description = payer ("ITC dividend", "SBI FD interest").
 - Refund/cashback/cancelled order: income, description = the SAME merchant as the purchase; never net it against the purchase.
 - Own-account transfers: "Transfer to <account name>" (expense) / "Transfer from <account name>" (income); "Self transfer" if unsure of the other account.
11. description = merchant/payee only: no fee/tax breakdowns; no UPI ids unless payee unknown (then "UPI/<handle>"); never invent names from handles. Use the recognisable merchant, not the legal entity ("Zepto", "DMart"). Marketplace (Amazon, Flipkart, Meesho): name the item if known ("Amazon - USB cable"), else "Amazon purchase". Shops, apps, brands, companies, brokers, clearing houses, government bodies and gateways are merchants, never people. referenceNumber = UPI/UTR/cheque/reference/invoice no. if printed, else omit.
12. Include every transaction exactly once. No opening/closing balance, total, subtotal or summary rows; never split one invoice into several transactions.
13. Never invent data: omit unreadable fields.

CATEGORIES
14. Every transaction (and invoice item) gets "category": a path of at most two levels, "Parent > Child", by what the merchant sells, not its name. Use ordinary personal-finance names and the SAME path for the same kind of spend every time, e.g. "Food & Dining > Restaurants", "Food & Dining > Groceries", "Transport > Fuel", "Transport > Taxi & Rideshare", "Bills & Utilities > Electricity", "Health > Pharmacy", "Shopping > Electronics", "Entertainment > Subscriptions", "Bank Charges", "Taxes", "Salary", "Interest". My app matches each path to my categories, or creates the missing ones, so you never need my list. A refund/cashback gets the SAME category as the purchase it reverses. Dividends and interest credits: "Dividends", "Interest". Omit category for lent/borrowed/repaid person payments, own-account transfers, card bill payments, investments and unidentifiable payees.

PEOPLE (lend/borrow)
15. For every payment to/from an individual other than me set "counterparty" (name spelled identically on every line; drop UPI id, bank code, Mr/Mrs) and "kind": lent (I gave, expect back; expense) | borrowed (I received, must return; income) | repaid_to_me (income) | repaid_by_me (expense) | gift_or_expense (no return expected: family support, rent, shared bill) | unknown (unclear — use it rather than guess). Decide from the pattern across ALL documents: money out to someone who later sends money back = lent + repaid_to_me; the reverse = borrowed + repaid_by_me. Money lent or repaid is neither income nor spending: the app files it in that person's ledger, so give those kinds NO category. "gift_or_expense" is real spending: give it a category (e.g. "Family Support", "Housing > Rent").
16. Add top-level "people": one {name, net, note} per counterparty whose kind isn't gift_or_expense. net is POSITIVE if they owe me, NEGATIVE if I owe them; note = one-line math. If there are none, return "people":[].`;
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
  const people = isObject(data) && Array.isArray(data.people) ? data.people : [];
  return enrichStatements(parseJsonStatements(data), people);
}

function parseJsonStatements(data: unknown): ParsedStatement[] {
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
        category: tx.category,
        counterparty: tx.counterparty,
        kind: tx.kind,
        notes: tx.notes,
        items: tx.items,
        merchant: tx.merchant,
        location: tx.location,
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
      category: r.category,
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
    category?: unknown;
    counterparty?: unknown;
    kind?: unknown;
    time?: unknown;
    items?: unknown;
    merchant?: unknown;
    location?: unknown;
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
    ...(text(raw.category, 100) && { category: text(raw.category, 100) }),
    ...(text(raw.counterparty, 120) && { counterparty: text(raw.counterparty, 120) }),
    ...(text(raw.kind, 30) && { kind: text(raw.kind, 30) }),
    ...(Array.isArray(raw.items) && raw.items.length && { items: readLineItems(raw.items) }),
    ...(text(raw.merchant, 255) && { merchant: text(raw.merchant, 255) }),
    ...(text(raw.location, 255) && { location: text(raw.location, 255) }),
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
