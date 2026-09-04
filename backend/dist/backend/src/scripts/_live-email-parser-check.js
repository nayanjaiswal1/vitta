"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const email_parser_service_1 = require("../modules/email/email-parser.service");
async function main() {
    const service = new email_parser_service_1.EmailParserService({});
    const from = 'ICICI Bank <credit_cards@icici.bank.in>';
    const subject = 'Transaction alert for your ICICI Bank Credit Card';
    const emails = [
        {
            label: 'CRED, small amount, two-comma INR figure in body',
            expected: { amount: 149.0, date: '2026-08-29', merchant: 'CRED' },
            body: `Dear Customer,\n\nYour ICICI Bank Credit Card XX7005 has been used for a transaction of INR 149.00 on Aug 29, 2026 at 01:55:12. Info: CRED.\n\nThe Available Credit Limit on your card is INR 1,07,556.99 and Total Credit Limit is INR 1,10,000.00. The above limits are a total of the limits of all the Credit Cards issued to the primary card holder, including any supplementary cards.\n\nIn case you have not done this transaction, to report it please call on 18002662 or SMS BLOCK space 7005 to 9215676766 from your registered mobile number and if you are outside India, call on 04071403333.`,
        },
        {
            label: 'AMAZON PAY, decimal amount',
            expected: { amount: 690.37, date: '2026-08-08', merchant: 'AMAZON PAY IN E COMMERCE' },
            body: `Dear Customer,\n\nYour ICICI Bank Credit Card XX7005 has been used for a transaction of INR 690.37 on Aug 08, 2026 at 11:43:58. Info: AMAZON PAY IN E COMMERCE.\n\nThe Available Credit Limit on your card is INR 1,04,522.40 and Total Credit Limit is INR 1,10,000.00.`,
        },
        {
            label: 'Large amount w/ commas',
            expected: { amount: 54995.0, date: '2026-02-28', merchant: 'AMAZON PAY IN E COMMERCE' },
            body: `Dear Customer,\n\nYour ICICI Bank Credit Card XX7005 has been used for a transaction of INR 54995.00 on Feb 28, 2026 at 01:50:56. Info: AMAZON PAY IN E COMMERCE.\n\nThe Available Credit Limit on your card is INR 69,368.25 and Total Credit Limit is INR 1,10,000.00.`,
        },
    ];
    let allPass = true;
    for (const e of emails) {
        const txs = await service.parseTransactions('test-user', from, subject, e.body, '');
        const tx = txs[0];
        const pass = txs.length === 1 &&
            tx?.amount === e.expected.amount &&
            tx?.date === e.expected.date &&
            tx?.merchant === e.expected.merchant &&
            tx?.type === 'expense';
        if (!pass)
            allPass = false;
        console.log(`\n=== ${e.label} ===`);
        console.log(`transactions found: ${txs.length}`);
        console.log(JSON.stringify(tx, null, 2));
        console.log(pass ? 'PASS' : 'FAIL', '(expected', JSON.stringify(e.expected), ')');
    }
    console.log(allPass ? '\nALL PASS' : '\nSOME FAILED');
    process.exit(allPass ? 0 : 1);
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=_live-email-parser-check.js.map