/**
 * How money moves between transactions, written once for every AI that edits them: the MCP
 * bulk tool, the "Edit transactions" prompt (served via GET /statement-sync/kit) and the
 * statement prompt. Mirrors balance-effects.ts.
 */
export const MONEY_RULES = {
  transfer:
    'A move between my own accounts is ONE transaction: type "transfer", from = the account the money left, to = the account it arrived in — never an expense plus an income. Paying a credit card bill ("Paid via UPI", "BBPS", "Payment received" on a card) is a transfer from the bank to the card. If both sides were recorded (an expense on one account and an income of the same amount within a few days on another), turn one into the transfer and delete the other. A transfer must be between two accounts in the same currency; when the currencies differ, leave it as an expense on the account it left and an income on the account it arrived in.',
  refund:
    'A refund, cashback or cancelled order is type "expense" with a NEGATIVE amount, in the same category as the purchase (a Meesho order of 143 then a Meesho credit of 143 → the credit is expense -143) — never income.',
  investment:
    'Money put into an investment (SIP, mutual fund, stocks, Zerodha/Groww/Kite, PPF, NPS, FD/RD, gold, chit fund) is a transfer from the bank to the account of type "investment" named after that place (create one if none fits) — never an expense. Redemptions, maturity or withdrawals coming back are the reverse transfer.',
  earnings:
    'Dividends, interest (FD, RD, savings, bonds) and other investment earnings are real money earned: type "income" on the account it landed in (usually the bank), category "Investments", description = who paid it (the company, fund or bank, e.g. "ITC dividend") — not a transfer. Only the money I put in and take back out of an investment is a transfer.',
  people:
    'Most payees are merchants or businesses. A payment to or from a person I know (the name of a person, e.g. in a UPI line — not a shop) is money between us, not my spending: money I sent that they owe back is a loan to them, a bill we shared is split with them (my part only is my spending), and money they sent me is them paying me back or lending to me. Put it in our one-to-one or the right group (create it if missing). Ask me if you are not sure whether a name is a person or a merchant.',
  unclear:
    'When you cannot tell whether a payment is spending, a transfer or an investment, or which of my accounts it belongs to, ask me instead of guessing. If it needs an account I do not have yet (e.g. an investment platform), ask whether to create it and with which type — never silently put it on another account.',
  balance:
    'A balance printed on a statement (opening, closing, available) is the account\'s real balance at the end of that date, negative when money is owed (credit card, loan). It is never a transaction: do not record it as one, and never add a "balance adjustment" transaction to make a balance match — the app sets the account to the statement\'s closing balance on its date, with later transactions added on top.',
  fees: 'description is the merchant/payee only; fee or tax breakdowns like "(Forex Fee = 22.59, GST = 4.06)" go in notes.',
} as const;

export const MONEY_RULES_TEXT = Object.values(MONEY_RULES)
  .map((rule) => `- ${rule}`)
  .join('\n');
