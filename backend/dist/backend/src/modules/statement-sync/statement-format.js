"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.JSON_TEMPLATE = exports.SHEET_COLUMNS = exports.isCardRefund = exports.isCardPayment = exports.StatementFormatError = exports.NEW_ACCOUNT_TYPES = exports.MAX_AMOUNT = exports.MAX_STATEMENTS = exports.MAX_STATEMENT_ROWS = void 0;
exports.buildTemplateWorkbook = buildTemplateWorkbook;
exports.buildPrompt = buildPrompt;
exports.parseStatementFile = parseStatementFile;
exports.extractJson = extractJson;
exports.parseAmount = parseAmount;
exports.parseDate = parseDate;
exports.parseTime = parseTime;
const xlsx = __importStar(require("xlsx"));
const line_items_1 = require("../transactions/line-items");
const money_rules_1 = require("../transactions/money-rules");
exports.MAX_STATEMENT_ROWS = 5000;
exports.MAX_STATEMENTS = 50;
exports.MAX_AMOUNT = 1_000_000_000_000;
const MIN_YEAR = 1900;
const MAX_DAYS_AHEAD = 366;
exports.NEW_ACCOUNT_TYPES = ['bank', 'card', 'wallet', 'loan', 'investment', 'other'];
class StatementFormatError extends Error {
}
exports.StatementFormatError = StatementFormatError;
const isCardPayment = (description) => /\b(paid|payment|bbps|autopay|auto debit|thank you)\b/i.test(description);
exports.isCardPayment = isCardPayment;
const isCardRefund = (accountType, tx) => accountType === 'card' && tx.type === 'income' && !(0, exports.isCardPayment)(tx.description);
exports.isCardRefund = isCardRefund;
const CHARGES_SUFFIX = /^(.+?)\s*\(([^()]*\b(?:fee|gst|igst|cgst|sgst|tax|markup|forex)\b[^()]*)\)\s*$/i;
exports.SHEET_COLUMNS = [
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
];
exports.JSON_TEMPLATE = {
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
function buildTemplateWorkbook() {
    const example = exports.JSON_TEMPLATE.statements[0];
    let balance = example.transactions.reduce((b, tx) => b - (tx.type === 'income' ? tx.amount : -tx.amount), example.account.closingBalance);
    const rows = example.transactions.map((tx) => [
        example.account.name,
        example.account.accountNumberLast4,
        example.account.bankName,
        tx.date,
        tx.description,
        tx.amount,
        tx.type,
        tx.referenceNumber ?? '',
        '',
        example.account.type,
        example.account.currency,
        (balance = (0, line_items_1.round2)(balance + (tx.type === 'income' ? tx.amount : -tx.amount))),
        tx.time ?? '',
    ]);
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([[...exports.SHEET_COLUMNS], ...rows]), 'Transactions');
    return xlsx.write(book, { type: 'buffer', bookType: 'xlsx' });
}
function buildPrompt(accounts, categoryNames = []) {
    const accountList = accounts.length
        ? accounts
            .map((a) => `- ${a.name}${a.bankName ? ` (${a.bankName})` : ''}${a.accountNumberLast4 ? `, ending ${a.accountNumberLast4}` : ''}`)
            .join('\n')
        : '- (none yet)';
    return `Convert the attached financial document(s) into JSON for my finance app. They can be any mix of:
bank or credit card statements, invoices, bills, receipts, payment screenshots, UPI/wallet histories, salary slips.

Return ONLY valid JSON (no markdown fences, no comments, no text before or after) with exactly this shape:
${JSON.stringify(exports.JSON_TEMPLATE, null, 2)}

Accounts:
1. One entry in "statements" per account (bank account, card, wallet, loan...). Several documents for the same account go into one entry.
2. account.name: use EXACTLY one of my account names below when the document belongs to it. If it is an account I don't have yet, use a clear new name (e.g. "ICICI Credit Card") — I can create it on import.
3. account.accountNumberLast4: last 4 digits of the account/card number if printed. account.bankName: the bank/issuer if known.
4. account.type (only matters for a new account): one of ${exports.NEW_ACCOUNT_TYPES.map((t) => `"${t}"`).join(', ')} ("card" = credit card).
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
    - Money put into an investment (SIP, mutual fund, stocks/broker, FD/RD, PPF, NPS, gold): description = the platform or fund (e.g. "Zerodha", "HDFC MF SIP", "SBI FD") so it can be moved to that investment account.
    - A dividend or interest credit: type "income", description = who paid it (e.g. "ITC dividend", "SBI FD interest").
    - A refund, cashback or cancelled order: description = the SAME merchant name as the purchase (e.g. "Meesho"), type "income". Never merge it into or net it against the purchase.
13. ${money_rules_1.MONEY_RULES.fees} ${money_rules_1.MONEY_RULES.merchants} referenceNumber: UPI/UTR/cheque/reference/invoice number if printed, else omit.
14. Include every transaction exactly once. Do NOT add opening/closing balance lines, totals, subtotals or summary rows as transactions, and never split one invoice into several transactions (its lines go in items).
15. Never invent data: if a value is unreadable, omit that field rather than guess.

My accounts:
${accountList}

My categories: ${categoryNames.length ? categoryNames.join(', ') : '(none yet — omit category)'}`;
}
function parseStatementFile(buffer, fileName) {
    const ext = fileName.toLowerCase().split('.').pop();
    const statements = ext === 'json'
        ? parseJson(buffer)
        : ['xlsx', 'xls', 'csv'].includes(ext ?? '')
            ? parseSheet(buffer)
            : null;
    if (!statements)
        throw new StatementFormatError('Upload a .json, .xlsx, .xls or .csv file');
    if (!statements.length)
        throw new StatementFormatError('The file has no statements');
    if (statements.length > exports.MAX_STATEMENTS) {
        throw new StatementFormatError(`Too many accounts (${statements.length}); the limit is ${exports.MAX_STATEMENTS} per file`);
    }
    const rowCount = statements.reduce((n, s) => n + s.transactions.length + s.errors.length, 0);
    if (rowCount > exports.MAX_STATEMENT_ROWS) {
        throw new StatementFormatError(`Too many rows (${rowCount}); the limit is ${exports.MAX_STATEMENT_ROWS}`);
    }
    for (const statement of statements) {
        flagRepeatedReferences(statement);
        statement.balance = balanceAnchor(statement);
    }
    return statements;
}
function extractJson(text) {
    const clean = text.replace(/^﻿/, '').trim();
    try {
        return JSON.parse(clean);
    }
    catch {
        const start = clean.search(/[[{]/);
        const end = Math.max(clean.lastIndexOf('}'), clean.lastIndexOf(']'));
        if (start < 0 || end <= start)
            throw new StatementFormatError('The file is not valid JSON');
        try {
            return JSON.parse(clean.slice(start, end + 1));
        }
        catch {
            throw new StatementFormatError('The file is not valid JSON');
        }
    }
}
function parseJson(buffer) {
    const data = extractJson(buffer.toString('utf8'));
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
        const statement = {
            account: {
                ...toAccountRef(a.name, a.accountNumberLast4, a.bankName, a.type, a.currency, a.openingBalance),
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
function parseSheet(buffer) {
    let book;
    try {
        book = xlsx.read(buffer, { type: 'buffer', cellDates: true });
    }
    catch {
        throw new StatementFormatError('Could not read the spreadsheet');
    }
    const sheet = book.Sheets['Transactions'] ?? book.Sheets[book.SheetNames[0]];
    if (!sheet)
        throw new StatementFormatError('The spreadsheet has no sheets');
    const records = xlsx.utils.sheet_to_json(sheet, { defval: '' });
    const byAccount = new Map();
    records.forEach((record, i) => {
        const r = {};
        for (const [k, v] of Object.entries(record))
            r[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = v;
        const account = toAccountRef(r.accountname, r.accountlast4, r.bankname, r.accounttype, r.currency, undefined);
        const key = [account.name, account.accountNumberLast4, account.bankName]
            .join('|')
            .toLowerCase();
        let statement = byAccount.get(key);
        if (!statement) {
            statement = { account, transactions: [], errors: [] };
            byAccount.set(key, statement);
        }
        const debit = str(r.debit ?? r.withdrawal);
        const credit = str(r.credit ?? r.deposit);
        const split = !str(r.amount) && (debit || credit);
        addRow(statement, i + 2, {
            date: r.date,
            time: r.time,
            description: r.description ?? r.narration,
            amount: split ? (debit ?? credit) : r.amount,
            type: split ? (debit ? 'expense' : 'income') : r.type,
            reference: r.reference ?? r.referencenumber,
            notes: r.notes,
        });
        const end = closing(r.balance, r.date);
        if (end.closingDate && !(end.closingDate < (statement.account.closingDate ?? ''))) {
            Object.assign(statement.account, end);
        }
    });
    return [...byAccount.values()];
}
function toAccountRef(name, last4, bank, type, currency, openingBalance) {
    const digits = str(last4)?.replace(/\D/g, '');
    const typeText = str(type)
        ?.toLowerCase()
        .replace(/[^a-z]/g, '');
    const accountType = typeText?.includes('card')
        ? 'card'
        : exports.NEW_ACCOUNT_TYPES.find((t) => t === typeText);
    const code = str(currency)?.toUpperCase();
    const opening = parseAmount(openingBalance);
    return {
        name: text(name, 100),
        accountNumberLast4: digits ? digits.slice(-4) : undefined,
        bankName: text(bank, 100),
        ...(accountType && { type: accountType }),
        ...(code && /^[A-Z]{3}$/.test(code) && { currency: code }),
        ...(opening !== null && Math.abs(opening) < exports.MAX_AMOUNT && { openingBalance: (0, line_items_1.round2)(opening) }),
    };
}
function closing(balance, date) {
    const amount = parseAmount(balance);
    const day = parseDate(date);
    return amount !== null && Math.abs(amount) < exports.MAX_AMOUNT
        ? { closingBalance: (0, line_items_1.round2)(amount), ...(day && { closingDate: day }) }
        : {};
}
function balanceAnchor({ account, transactions }) {
    const days = transactions.map((tx) => tx.date).sort();
    const closingDate = account.closingDate ?? days[days.length - 1];
    if (account.closingBalance !== undefined && closingDate) {
        return { date: closingDate, amount: account.closingBalance };
    }
    if (account.openingBalance === undefined || !days.length)
        return undefined;
    const before = new Date(`${days[0]}T00:00:00Z`);
    before.setUTCDate(before.getUTCDate() - 1);
    return { date: before.toISOString().slice(0, 10), amount: account.openingBalance };
}
const INCOME_WORDS = new Set(['income', 'credit', 'cr', 'deposit', 'refund', 'cashback']);
const EXPENSE_WORDS = new Set(['expense', 'debit', 'dr', 'withdrawal', 'payment', 'purchase']);
function addRow(statement, row, raw) {
    const date = parseDate(raw.date);
    const time = parseTime(raw.time) ?? parseTime(raw.date);
    const signed = parseAmount(raw.amount);
    const typeText = str(raw.type)?.toLowerCase();
    const type = typeText && INCOME_WORDS.has(typeText)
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
            : Math.abs(signed) >= exports.MAX_AMOUNT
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
        date: date,
        ...(time && { time }),
        ...splitCharges(text(raw.description, 500) ?? '(no description)', text(raw.notes, 1000)),
        amount: (0, line_items_1.round2)(Math.abs(signed)),
        type: type,
        referenceNumber: text(raw.reference, 120),
        ...(Array.isArray(raw.items) && raw.items.length && { items: (0, line_items_1.readLineItems)(raw.items) }),
    });
}
function splitCharges(description, notes) {
    const m = CHARGES_SUFFIX.exec(description);
    if (!m)
        return { description, notes };
    return { description: m[1], notes: [m[2], notes].filter(Boolean).join('\n') };
}
function itemsProblem(items) {
    if (items === undefined || items === null)
        return null;
    if (!Array.isArray(items))
        return '"items" must be a list';
    if (items.length > line_items_1.MAX_LINE_ITEMS)
        return `more than ${line_items_1.MAX_LINE_ITEMS} items`;
    const usable = (0, line_items_1.readLineItems)(items).length;
    return usable === items.length
        ? null
        : `${items.length - usable} item(s) have no amount — each item needs a positive amount`;
}
function flagRepeatedReferences(statement) {
    const seen = new Map();
    statement.transactions = statement.transactions.filter((tx) => {
        if (!tx.referenceNumber)
            return true;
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
function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}
function str(value) {
    if (value === null || value === undefined || typeof value === 'object')
        return undefined;
    const s = String(value).trim();
    return s || undefined;
}
function text(value, max) {
    const s = str(value)
        ?.replace(/[\u0000-\u001F\u007F]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return s ? s.slice(0, max) : undefined;
}
function parseAmount(value) {
    if (typeof value === 'number')
        return Number.isFinite(value) ? value : null;
    const s = str(value);
    if (!s)
        return null;
    const negative = /^\(.*\)$/.test(s) || s.startsWith('-') || /dr\.?$/i.test(s);
    const digits = s.replace(/[^0-9.]/g, '');
    if (!digits || digits.split('.').length > 2)
        return null;
    const n = Number(digits);
    if (!Number.isFinite(n))
        return null;
    return negative ? -n : n;
}
function parseDate(value) {
    let day = null;
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime()))
            return null;
        day = formatDay(value.getFullYear(), value.getMonth() + 1, value.getDate());
    }
    else {
        const s = str(value);
        if (!s)
            return null;
        const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        const dayFirst = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[\sT,]|$)/);
        if (iso)
            day = formatDay(+iso[1], +iso[2], +iso[3]);
        else if (dayFirst)
            day = formatDay(+dayFirst[3], +dayFirst[2], +dayFirst[1]);
    }
    if (!day)
        return null;
    const latest = new Date(Date.now() + MAX_DAYS_AHEAD * 86_400_000).toISOString().slice(0, 10);
    return day >= `${MIN_YEAR}-01-01` && day <= latest ? day : null;
}
function parseTime(value) {
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime()))
            return null;
        const [h, m, s] = [value.getHours(), value.getMinutes(), value.getSeconds()];
        return h || m || s ? formatTime(h, m, s) : null;
    }
    const match = str(value)?.match(/(?:^|[\sT,])(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?/i);
    if (!match)
        return null;
    let h = +match[1];
    const meridiem = match[4]?.[0].toLowerCase();
    if (meridiem && (h < 1 || h > 12))
        return null;
    if (meridiem === 'p' && h < 12)
        h += 12;
    if (meridiem === 'a' && h === 12)
        h = 0;
    return formatTime(h, +match[2], match[3] ? +match[3] : 0);
}
function formatTime(h, m, s) {
    if (h > 23 || m > 59 || s > 59)
        return null;
    const pad = (n) => String(n).padStart(2, '0');
    return s ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}`;
}
function formatDay(y, m, d) {
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
        return null;
    }
    return date.toISOString().slice(0, 10);
}
