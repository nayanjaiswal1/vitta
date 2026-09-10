"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const entities_1 = require("../../database/entities");
const redact_1 = require("./redact");
describe('redactPii', () => {
    it('strips account/IFSC/phone details from an ICICI-style alert while keeping the amount and merchant', () => {
        const text = 'Rs. 1,234.00 spent on your ICICI Bank Card XX1234 at AMAZON PAY on 05-Sep-26. ' +
            'A/c 000401234567 IFSC ICIC0000104. Contact us at 9876543210.';
        const redacted = (0, redact_1.redactPii)(text);
        expect(redacted).toContain('Rs. 1,234.00');
        expect(redacted).toContain('AMAZON PAY');
        expect(redacted).not.toContain('000401234567');
        expect(redacted).not.toContain('ICIC0000104');
        expect(redacted).not.toContain('9876543210');
    });
});
describe('redactMcpResult', () => {
    const account = {
        id: 'acc-1',
        name: 'HDFC Savings',
        bankName: 'HDFC',
        accountNumberLast4: '4321',
        ifscCode: 'HDFC0001234',
        statementPassword: 'super-secret',
        alternateAccountNumbers: ['1111'],
        balance: 50000,
    };
    it('drops always-sensitive fields and masks identifiers for a READ-only caller', () => {
        const out = (0, redact_1.redactMcpResult)(account, [entities_1.ApiTokenScope.READ], true);
        expect(out.statementPassword).toBeUndefined();
        expect(out.alternateAccountNumbers).toBeUndefined();
        expect(out.ifscCode).toBe('••••1234');
        expect(out.accountNumberLast4).toBe('••••4321');
        expect(out.balance).toBeNull();
    });
    it('reveals identifiers and balance for an ADMIN-scoped caller, but still drops the password', () => {
        const out = (0, redact_1.redactMcpResult)(account, [entities_1.ApiTokenScope.ADMIN], true);
        expect(out.statementPassword).toBeUndefined();
        expect(out.ifscCode).toBe('HDFC0001234');
        expect(out.balance).toBe(50000);
    });
    it('leaves non-balance aggregates (e.g. analytics) untouched', () => {
        const summary = { totalIncome: 100, totalExpense: 40 };
        expect((0, redact_1.redactMcpResult)(summary, [entities_1.ApiTokenScope.READ], true)).toEqual(summary);
    });
    it('masks a balance aggregate that sits beside, not inside, the account objects', () => {
        const listResult = { accounts: [account], summary: { totalAccounts: 1, totalBalance: 50000 } };
        const out = (0, redact_1.redactMcpResult)(listResult, [entities_1.ApiTokenScope.READ], true);
        expect(out.summary.totalBalance).toBeNull();
        expect(out.summary.totalAccounts).toBe(1);
    });
    it('redacts an account nested inside another object, e.g. a transaction', () => {
        const tx = { id: 'tx-1', amount: 20, account };
        const out = (0, redact_1.redactMcpResult)(tx, [entities_1.ApiTokenScope.READ], true);
        expect(out.account.statementPassword).toBeUndefined();
        expect(out.account.accountNumberLast4).toBe('••••4321');
    });
});
//# sourceMappingURL=redact.spec.js.map