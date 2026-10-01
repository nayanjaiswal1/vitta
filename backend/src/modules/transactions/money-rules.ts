/**
 * How money moves between transactions, written once for every AI that edits them: the MCP
 * bulk tool, the "Edit transactions" prompt (served via GET /statement-sync/kit) and the
 * statement prompt. Mirrors balance-effects.ts.
 */
export const MONEY_RULES = {
  transfer:
    'A move between my own accounts is ONE transaction: type "transfer", from = the account the money left, to = the account it arrived in — never an expense plus an income. Paying a credit card bill ("Paid via UPI", "BBPS", "Payment received" on a card) is a transfer from the bank to the card. If both sides were recorded (an expense on one account and an income of the same amount within a few days on another), turn one into the transfer and delete the other.',
  refund:
    'A refund, cashback or cancelled order is type "expense" with a NEGATIVE amount, in the same category as the purchase (a Meesho order of 143 then a Meesho credit of 143 → the credit is expense -143) — never income.',
  fees: 'description is the merchant/payee only; fee or tax breakdowns like "(Forex Fee = 22.59, GST = 4.06)" go in notes.',
} as const;

export const MONEY_RULES_TEXT = Object.values(MONEY_RULES)
  .map((rule) => `- ${rule}`)
  .join('\n');
