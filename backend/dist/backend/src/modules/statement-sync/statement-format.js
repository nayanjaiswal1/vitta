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
exports.JSON_TEMPLATE = exports.SHEET_COLUMNS = exports.StatementFormatError = exports.MAX_STATEMENT_ROWS = void 0;
exports.buildTemplateWorkbook = buildTemplateWorkbook;
exports.buildPrompt = buildPrompt;
exports.parseStatementFile = parseStatementFile;
exports.parseDate = parseDate;
const xlsx = __importStar(require("xlsx"));
exports.MAX_STATEMENT_ROWS = 5000;
class StatementFormatError extends Error {
}
exports.StatementFormatError = StatementFormatError;
exports.SHEET_COLUMNS = [
    'account_name',
    'account_last4',
    'bank_name',
    'date',
    'description',
    'amount',
    'type',
    'reference',
];
exports.JSON_TEMPLATE = {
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
function buildTemplateWorkbook() {
    const example = exports.JSON_TEMPLATE.statements[0];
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
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([[...exports.SHEET_COLUMNS], ...rows]), 'Transactions');
    return xlsx.write(book, { type: 'buffer', bookType: 'xlsx' });
}
function buildPrompt(accounts) {
    const accountList = accounts.length
        ? accounts
            .map((a) => `- ${a.name}${a.bankName ? ` (${a.bankName})` : ''}${a.accountNumberLast4 ? `, ending ${a.accountNumberLast4}` : ''}`)
            .join('\n')
        : '- (none yet)';
    return `Convert the attached bank / credit card statement(s) into JSON for my finance app.

Return ONLY valid JSON (no markdown, no comments) with exactly this shape:
${JSON.stringify(exports.JSON_TEMPLATE, null, 2)}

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
    const rowCount = statements.reduce((n, s) => n + s.transactions.length + s.errors.length, 0);
    if (rowCount > exports.MAX_STATEMENT_ROWS) {
        throw new StatementFormatError(`Too many rows (${rowCount}); the limit is ${exports.MAX_STATEMENT_ROWS}`);
    }
    return statements;
}
function parseJson(buffer) {
    let data;
    try {
        data = JSON.parse(buffer.toString('utf8').replace(/^﻿/, ''));
    }
    catch {
        throw new StatementFormatError('The file is not valid JSON');
    }
    const list = Array.isArray(data) ? data : data?.statements;
    if (!Array.isArray(list)) {
        throw new StatementFormatError('Expected a "statements" array at the top level');
    }
    let row = 0;
    return list.map((raw) => {
        const s = (raw ?? {});
        const statement = {
            account: toAccountRef(s.account?.name, s.account?.accountNumberLast4, s.account?.bankName),
            transactions: [],
            errors: [],
        };
        for (const tx of Array.isArray(s.transactions) ? s.transactions : []) {
            row += 1;
            const t = (tx ?? {});
            addRow(statement, row, t.date, t.description, t.amount, t.type, t.referenceNumber);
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
    const records = xlsx.utils.sheet_to_json(sheet, { defval: '' });
    const byAccount = new Map();
    records.forEach((record, i) => {
        const r = {};
        for (const [k, v] of Object.entries(record))
            r[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = v;
        const account = toAccountRef(r.accountname, r.accountlast4, r.bankname);
        const key = [account.name, account.accountNumberLast4, account.bankName]
            .join('|')
            .toLowerCase();
        let statement = byAccount.get(key);
        if (!statement) {
            statement = { account, transactions: [], errors: [] };
            byAccount.set(key, statement);
        }
        addRow(statement, i + 2, r.date, r.description, r.amount, r.type, r.reference);
    });
    return [...byAccount.values()];
}
function toAccountRef(name, last4, bank) {
    const digits = str(last4)?.replace(/\D/g, '');
    return {
        name: str(name),
        accountNumberLast4: digits ? digits.slice(-4) : undefined,
        bankName: str(bank),
    };
}
function addRow(statement, row, rawDate, rawDescription, rawAmount, rawType, rawReference) {
    const date = parseDate(rawDate);
    const signed = parseAmount(rawAmount);
    const typeText = str(rawType)?.toLowerCase();
    const type = typeText === 'income' || typeText === 'credit' || typeText === 'cr'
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
        date: date,
        description: (str(rawDescription) ?? '(no description)').slice(0, 500),
        amount: Math.round(Math.abs(signed) * 100) / 100,
        type: type,
        referenceNumber: str(rawReference)?.slice(0, 120),
    });
}
function str(value) {
    if (value === null || value === undefined)
        return undefined;
    const s = String(value).trim();
    return s || undefined;
}
function parseAmount(value) {
    if (typeof value === 'number')
        return Number.isFinite(value) ? value : null;
    const s = str(value)?.replace(/[^0-9.\-]/g, '');
    if (!s)
        return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}
function parseDate(value) {
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime()))
            return null;
        return formatDay(value.getFullYear(), value.getMonth() + 1, value.getDate());
    }
    const s = str(value);
    if (!s)
        return null;
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m)
        return formatDay(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (m)
        return formatDay(+m[3], +m[2], +m[1]);
    return null;
}
function formatDay(y, m, d) {
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
        return null;
    }
    return date.toISOString().slice(0, 10);
}
//# sourceMappingURL=statement-format.js.map