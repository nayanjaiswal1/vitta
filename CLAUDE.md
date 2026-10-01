# FMS - System Documentation

## AI Assistant Guidelines

**CRITICAL**: When working on this project:

- **DO NOT** create new markdown documentation files (\*.md) unless explicitly requested
- **DO NOT** create summary files, activity logs, or changelog documents
- **ALWAYS** update existing relevant documentation for changes
- **ONLY** create markdown files if the user explicitly asks for them
- Focus on code changes, not documentation proliferation
- **DO NOT** write new test cases (no new spec/test files or `it(...)` blocks) unless explicitly requested; only fix existing tests that a change breaks

## Project Structure

- `backend/`: NestJS API - modules under `backend/src/modules`
- `frontend/`: React + Vite app - features under `frontend/src/features`
- `shared/`: Cross-app TypeScript types
- `docs/`: Documentation (mcp-protocol.md, architecture.md, feature-roadmap.md)

## Key Commands

```bash
# Start local stack
docker-compose up -d

# Backend dev
cd backend && npm run start:dev

# Frontend dev
cd frontend && npm run dev

# Tests
cd backend && npm test
cd frontend && npm run test

# Lint
cd backend && npm run lint && npm run format:check
cd frontend && npm run lint && npm run format:check
```

## Claude Code shortcuts

Project-scoped slash commands live in `.claude/commands/`:

- `/fms-up` — start docker services, backend, and frontend dev servers
- `/fms-down` — stop dev servers and docker services
- `/fms-lint` — run lint + format:check on both workspaces
- `/fms-test` — run backend and frontend tests
- `/fms-fix` — auto-fix lint + formatting (does not commit)

Auto-triggering skills in `.claude/skills/`:

- `fms-migration` — followed automatically whenever a schema change is in scope (entity edits, migration generation, etc.)

`.claude/settings.json` is committed (shared hooks + permissions). `.claude/settings.local.json` is gitignored — put personal overrides there.

## Design System

Token-first, theme-agnostic design system in `frontend/src/design-system/`. Use semantic color tokens, variant APIs, and spacing scale. See `frontend/src/design-system/README.md` for details.

## Recent Features

- **AI Agent Protocol (MCP)** - Spec-compliant MCP (JSON-RPC + OAuth 2.1/PKCE/DCR) at `POST /mcp`, so Claude Desktop/claude.ai can connect as a remote connector; legacy REST shape kept at `/mcp/v1/{tools,call,health}`. See `docs/mcp-protocol.md`.
- **AI sync & edit (Statement Sync + AI Bulk Edit)** - One modal on the Transactions page (header dropdown "AI sync & edit", or "AI edit" on a selection), `frontend/src/features/statement-sync/components/AiSyncModal.tsx`, with two modes: "From a statement" and "Edit transactions" (`AiBulkEditPanel`), plus a shared "Past changes" list. Both write to the change history (sources `statement_sync`, `ai_bulk_edit`), so either can be reverted.
- **Statement Sync** - "From a statement" mode: copy an AI prompt (personalised with the user's accounts) or download a JSON/Excel template, upload one file (or paste the AI's JSON / CSV text) covering any number of accounts, then review per account what matches, differs, or exists on only one side and apply add/fix/delete. The prompt also covers invoices/bills/receipts (one expense each; invoice no. → `referenceNumber`, items → `notes`), and an unrecognised account can be created during review (file hints: `type`, `currency`, `openingBalance`). In review, each line to add can get its description/category/notes filled in, and "Auto-detect categories" fills categories via `POST /ai/categorize-bulk`. On apply, every transaction the statement confirms (matched, fixed or added) is stamped `metadata.statementVerification {at,label}`, shown as "Verified by statement" in the transaction drawer. Statement balance: the file's `account.closingBalance`/`closingDate` (or a sheet's running `balance` column, or the opening balance as of the day before the first line) is shown in review against the app's balance for that day, and on apply the account's balance is set to that figure plus everything dated after it (revertible). The same rule (`setBalanceAsOf` / `balanceOn` in `balance-effects.ts`) is used by the PDF statement upload (closing balance or last running balance; card/loan amounts due become negative), MCP `statement_import` (`account.closingBalance`/`closingDate`) and `account_update_balance` (`asOf`); `MONEY_RULES.balance` tells every AI that a printed balance is never a transaction. The parser tolerates AI-wrapped JSON, debit/credit columns and accounting amounts, and rejects implausible rows per-row. `backend/src/modules/statement-sync` (file format in `statement-format.ts`, pairing in `statement-matcher.ts`), UI in `frontend/src/features/statement-sync`. Replaced the old reconciliation module.
- **Change History (versioning)** - Generic, revertible log of batch changes: `change_sets` table, `backend/src/modules/change-history` (`record(userId, source, label, changes)`, `POST /change-history/:id/revert` restores the state before a set, undoing newer sets first). Statement Sync records each apply; reuse it for any batch feature. UI: `frontend/src/features/change-history/ChangeHistoryList.tsx` (`source` prop).
- **AI Bulk Edit** - "Edit transactions" mode of AI sync & edit: "Run with AI" sends the prompt to the server AI (`POST /ai/bulk-edit`, returns the raw reply, 10/min) and fills the reply box; or it copies a compact prompt (short refs, not uuids) to paste into any AI (with each row's account/toAccount and rules for card payments → transfers, refunds → negative expenses, fees → notes), then paste its JSON reply back to review. The AI is told to ask instead of guessing (`MONEY_RULES.unclear`): its reply can carry `questions` (shown with an answer box → "Run again with my answers") and `newAccounts` (e.g. an investment platform; created on apply), and `split` (money with people: `{ref, with, group?, myShare?}` — reuses the person's one-to-one / named group or creates it, then `POST /transactions/:id/split`; `MONEY_RULES.people` tells every AI that most payees are merchants and to ask when a name might be a friend) (each field shown old → new; fields the AI echoed unchanged are dropped) and apply. Backed by `POST /transactions/bulk-apply` (`{updates, deleteIds}`, per-item errors; each run is saved as a revertible change set) and the MCP tool `transactions_bulk_apply`. Parser in `frontend/src/features/transactions/ai-bulk-edit.ts`.
- **Transfers & Refunds** - A transfer (e.g. paying a credit card from the bank) is ONE row: `accountId` = from, `transferToAccountId` = to; never an expense + income. A refund/cashback is an expense with a negative amount (in the purchase's category), so it nets out of spending/budgets. All balance math goes through `backend/src/modules/transactions/balance-effects.ts`. Statement Sync sees transfers from both sides and suggests pairing card payments (in-file, or converting an existing expense on the other account); a card payment line ("Paid via UPI/BBPS…", `CARD_PAYMENT_PATTERN`) with no other side defaults to a transfer from the bank that last paid that card (or the only bank account), and any other money-in on a card is saved as a refund ("Refund" badge in review). A card's "(Forex Fee = …, GST = …)" suffix is moved from the description to notes. Trading: the "Trading" bulk action on the Transactions page (`TradingModal.tsx`, `POST /transactions/settle-trades`) turns money sent to/received from a broker into transfers with a trading account and, when the trades are closed, books only the net as one profit (income) / loss (expense) on that account; revertible (change source `trading`). Investments: a place you invest (Zerodha, PPF, an FD…) is an account of type `investment`, and paying into it is a transfer bank → that account (the same "Invest / Trading" action; P/L is only offered once money has come back). The AI rule lives in `money-rules.ts` (`investment`). Investment accounts are listed in their own section and kept out of the spendable total (`summary.investedBalance`, `isInvestmentAccount()`); the Investments page (lots) stays optional, for units/current value. UI: Expense/Income/Transfer/Refund picker in the transaction form, "Add cashback / refund" on an expense's drawer; `frontend/src/features/transactions/utils/transactionKind.ts`.
- **Monthly Review report** - Every user gets a default "Monthly Review" report (created when they have no reports; kind `monthly_summary`, no fixed dates). Report templates store `period: 'month' | 'year'` instead of dates, so a saved report always covers the current period; `GET /reports/:id/preview?month=YYYY-MM` views another month. The monthly summary returns every expense, categories vs last month, and a rule-based health score + suggestions (`backend/src/modules/reports/services/monthly-review.ts`; savings rate 40, spending vs last month 20, budgets kept 25, category spread 15), also printed in the PDF export. UI: `frontend/src/features/reports/components/ReportPreview.tsx` (month picker).
- **API Tokens** - Users can create API tokens with scopes (read/write/admin) for AI tool integration

## Security Notes

- Never commit secrets - use `.env` files
- For schema changes, ship migrations and verify they run before opening a release PR
