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
const xlsx = __importStar(require("xlsx"));
const statement_format_1 = require("./statement-format");
const statement_matcher_1 = require("./statement-matcher");
const json = (data) => Buffer.from(JSON.stringify(data));
describe('parseStatementFile', () => {
    it('parses the JSON template it hands out', () => {
        const [statement] = (0, statement_format_1.parseStatementFile)(json(statement_format_1.JSON_TEMPLATE), 'x.json');
        expect(statement.account).toEqual({
            name: 'HDFC Savings',
            accountNumberLast4: '1234',
            bankName: 'HDFC Bank',
        });
        expect(statement.transactions).toHaveLength(2);
        expect(statement.errors).toEqual([]);
    });
    it('round-trips the Excel template', () => {
        const [statement] = (0, statement_format_1.parseStatementFile)((0, statement_format_1.buildTemplateWorkbook)(), 'template.xlsx');
        expect(statement.account.name).toBe('HDFC Savings');
        expect(statement.transactions.map((t) => [t.row, t.date, t.amount, t.type])).toEqual([
            [2, '2026-09-01', 349.5, 'expense'],
            [3, '2026-09-03', 85000, 'income'],
        ]);
    });
    it('groups sheet rows into one statement per account', () => {
        const sheet = xlsx.utils.aoa_to_sheet([
            [...statement_format_1.SHEET_COLUMNS],
            ['Savings', '', '', '2026-09-01', 'A', 10, 'expense', ''],
            ['Card', '9876', '', '2026-09-02', 'B', 20, 'expense', ''],
            ['Savings', '', '', '2026-09-03', 'C', 30, 'income', ''],
        ]);
        const book = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(book, sheet, 'Transactions');
        const buffer = xlsx.write(book, { type: 'buffer', bookType: 'csv' });
        const statements = (0, statement_format_1.parseStatementFile)(buffer, 's.csv');
        expect(statements.map((s) => [s.account.name, s.transactions.length])).toEqual([
            ['Savings', 2],
            ['Card', 1],
        ]);
    });
    it('reports bad rows instead of guessing, and keeps the good ones', () => {
        const [statement] = (0, statement_format_1.parseStatementFile)(json({
            statements: [
                {
                    account: { name: 'A' },
                    transactions: [
                        { date: '31/02/2026', description: 'bad date', amount: 5, type: 'expense' },
                        { date: '2026-09-01', description: 'no type', amount: 5 },
                        { date: '2026-09-01', description: 'negative', amount: '-1,250.00' },
                        { date: '2026-09-02', description: 'ok', amount: 7, type: 'credit' },
                    ],
                },
            ],
        }), 's.json');
        expect(statement.errors.map((e) => e.row)).toEqual([1, 2]);
        expect(statement.transactions.map((t) => [t.description, t.amount, t.type])).toEqual([
            ['negative', 1250, 'expense'],
            ['ok', 7, 'income'],
        ]);
    });
    it('rejects unsupported and malformed files', () => {
        expect(() => (0, statement_format_1.parseStatementFile)(Buffer.from('x'), 's.pdf')).toThrow(statement_format_1.StatementFormatError);
        expect(() => (0, statement_format_1.parseStatementFile)(Buffer.from('{'), 's.json')).toThrow(statement_format_1.StatementFormatError);
        expect(() => (0, statement_format_1.parseStatementFile)(json({ foo: 1 }), 's.json')).toThrow(statement_format_1.StatementFormatError);
    });
    it('reads ISO and day-first dates only', () => {
        expect((0, statement_format_1.parseDate)('2026-09-05')).toBe('2026-09-05');
        expect((0, statement_format_1.parseDate)('05/09/2026')).toBe('2026-09-05');
        expect((0, statement_format_1.parseDate)('Sep 5 2026')).toBeNull();
    });
});
describe('matchStatement', () => {
    const stx = (row, date, amount, description, extra = {}) => ({ row, date, amount, description, type: 'expense', ...extra });
    const atx = (id, date, amount, description, extra = {}) => ({ id, date, amount, description, type: 'expense', referenceNumber: null, ...extra });
    it('pairs the same event even with a noisy bank description and a shifted date', () => {
        const { lines, onlyInApp } = (0, statement_matcher_1.matchStatement)([stx(1, '2026-09-02', 349.5, 'UPI/SWIGGY/4123@ybl')], [atx('a', '2026-09-01', 349.5, 'Swiggy')]);
        expect(lines[0].match?.id).toBe('a');
        expect(onlyInApp).toEqual([]);
    });
    it('pairs a same-day, same-merchant line whose amount differs (typo in the app)', () => {
        const { lines } = (0, statement_matcher_1.matchStatement)([stx(1, '2026-09-01', 450, 'Amazon order')], [atx('a', '2026-09-01', 405, 'amazon')]);
        expect(lines[0].match?.id).toBe('a');
    });
    it('never gives one app transaction to two statement lines', () => {
        const { lines } = (0, statement_matcher_1.matchStatement)([stx(1, '2026-09-01', 100, 'Uber'), stx(2, '2026-09-01', 100, 'Uber')], [atx('a', '2026-09-01', 100, 'Uber')]);
        expect(lines.filter((l) => l.match).length).toBe(1);
    });
    it('prefers the exact candidate when two could match', () => {
        const { lines } = (0, statement_matcher_1.matchStatement)([stx(1, '2026-09-05', 100, 'Netflix')], [atx('far', '2026-09-02', 100, 'Netflix'), atx('exact', '2026-09-05', 100, 'Netflix')]);
        expect(lines[0].match?.id).toBe('exact');
    });
    it('matches on reference number regardless of amount', () => {
        const { lines } = (0, statement_matcher_1.matchStatement)([stx(1, '2026-09-01', 99, 'X', { referenceNumber: 'R1' })], [atx('a', '2026-09-03', 10, 'Y', { referenceNumber: 'R1' })]);
        expect(lines[0].match?.id).toBe('a');
    });
    it('leaves unrelated lines unmatched and only flags app rows inside the statement period', () => {
        const { lines, onlyInApp } = (0, statement_matcher_1.matchStatement)([stx(1, '2026-09-01', 10, 'Coffee'), stx(2, '2026-09-10', 20, 'Lunch')], [
            atx('inside', '2026-09-05', 500, 'Rent'),
            atx('before', '2026-08-30', 777, 'Old'),
            atx('far', '2026-09-20', 20, 'Lunch'),
        ]);
        expect(lines.map((l) => l.match)).toEqual([null, null]);
        expect(onlyInApp.map((a) => a.id)).toEqual(['inside']);
    });
});
//# sourceMappingURL=statement-sync.spec.js.map