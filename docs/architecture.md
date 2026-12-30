# Transaction Management Architecture

## Goal

Implement a production-ready transaction system with one canonical transaction contract shared across backend, web, and mobile. The design must support:

- personal, shared, group, family, lend, and borrow scopes
- document-backed transaction capture
- guided chat-based creation
- review workflows
- collaborative balances and split math
- auditability and ownership protection

## Architectural Decisions

### Canonical transaction aggregate

The core backend aggregate is a transaction record plus related collaboration, attachment, document, and audit metadata. The transaction remains the primary navigation object everywhere.

The canonical aggregate contains:

- core transaction identity and lifecycle
- amount, currency, payment mode, and category
- owner and source protections
- optional collaborative split payload
- optional computed collaboration balance payload and settlement history
- optional document summary payload
- optional linked lend/borrow metadata
- audit trail references

### Scope model

Use a single `scope` enum for the business context:

- `personal`
- `shared`
- `group`
- `family`
- `lend`
- `borrow`

Use separate `direction` / `type` semantics for cashflow behavior:

- `income`
- `expense`
- `transfer`

This keeps reporting and collaboration orthogonal.

### Review and ownership model

Transactions can be created in:

- `draft`
- `pending_review`
- `confirmed`
- `settled`
- `cancelled`

Owner-protected source fields:

- core amount
- source ownership
- original payer-of-record when the transaction is personal source data

Collaborators may update allowed collaborative fields, notes, settlement state, and split structures subject to policy.

Phase 1 hardening adds two concrete enforcement points:

- transaction updates may include an expected `version` so stale clients can be rejected with a conflict instead of silently overwriting newer edits
- arbitrary metadata patches are sanitized server-side so reserved review, ownership, source, and lifecycle fields cannot be rewritten through metadata escape hatches

### Collaboration and settlement model

Phase 2 introduces a canonical collaboration engine inside the transaction module:

- one normalization path for collaborative transaction metadata
- one deterministic split calculator supporting `equal`, `exact`, `percentage`, and `shares`
- one balance summary model exposing payable, receivable, outstanding, and settlement recommendation data
- one settlement-recording path that appends settlement history and recomputes outstanding balances without mutating original transaction facts
- one aggregate-ledger summarizer that can recompute collaborative balances from stored expense rows and settlement rows in legacy modules

Group and shared-expense modules now use this engine for balance recomputation and settlement suggestions while preserving their existing tables and API shells. The remaining work is surface consolidation, not calculator duplication.

Money with a person lives in their `one_to_one` group (a group for several people):

- **Settlement transaction** (`type: 'settlement'`): a bank row lending, repaying or receiving money from a person. Positive = paid to them, negative = received. It moves the account balance like an expense but is never spending or income, so every expense/income report skips it. Splitting it links a `LedgerEntryKind.SETTLEMENT` entry (`splitTransaction` with `withMemberId`), and the group balance shows what is still owed. A balance of 0 means settled.
- **Paid for me** (`GroupsService.addEntry`, AI `theyPaid`): something a person bought for me with no bank row of mine (e.g. on their card). My later repayments stay expenses in the item's category (counted when I pay), split with them at `myShare` 0, so the debt settles.
- The AI edit flow (`AiBulkApplyService`) finds the person's one-to-one by name or creates it, and re-reads groups after a create so the next row with that person lands in the same group.

### Attachment and parsing platform

Introduce a storage abstraction:

- `StorageProvider` interface
- `LocalStorageProvider` implementation now
- future `S3StorageProvider` without feature-level rewrites

Document parsing remains provider-based. User preference selects the parsing provider when permitted by plan/policy.

Persist only finance-useful document-derived data:

- merchant/vendor name
- invoice or receipt number
- issue date
- total, subtotal, tax, tip, discount
- currency
- payment mode if visible
- line items only when materially useful
- confidence and provenance

The storage abstraction now supports configurable providers (`local` or `s3`), signed URL delivery/cleanup for bucket-backed files, and per-request policy flags (delete/dedup) so attachments can move to object storage without code changes.

Do not persist unnecessary raw OCR-derived content into transaction metadata.

### Document processing review pipeline

- Store document request file hashes to flag duplicate uploads and avoid reprocessing identical PDFs.
- Persist document summaries and field-level provenance metadata on responses so clients can explain where each extracted field came from.
- Low-confidence or incomplete parses automatically create review queue entries; APIs expose pending reviews and resolve actions so reviewers can correct data before it hits transactions.

### Chat orchestration

Chat is a persisted server-side flow using conversation metadata as the working state machine. Each conversation can maintain:

- draft transaction payload
- missing required fields
- document extraction references
- selected provider
- linked transaction ids created from chat

Assistant messages may emit:

- follow-up prompts
- extraction summaries
- transaction cards
- review-state guidance

### UX architecture

Web:

- list-first layout
- primary detail in right drawer
- edit in dedicated form surface
- chat cards deep-link to the same drawer state

Mobile:

- list screen
- full-screen native detail
- full-screen chat flow
- transaction cards navigate to detail screen

## Integration Boundaries

### Shared contracts

`shared/` owns:

- enums
- DTO-like app-facing models
- chat card payloads
- collaborative participant and split models

### Backend

`backend/` owns:

- persistence
- orchestration
- permissions
- audit logging
- storage and parsing integrations

### Frontend and mobile

UI clients own:

- rendering
- optimistic interaction
- local draft UX
- navigation state

Business rules should not fork between clients.

## Implementation Sequence

1. Normalize shared transaction/chat/document contracts.
2. Refactor backend serialization and chat orchestration around the canonical model.
3. Add storage abstraction and attachment metadata shaping.
4. Implement web list/detail drawer and chat transaction cards.
5. Align mobile list/detail and add chat transaction flow.
6. Verify with lint, build, and targeted tests.

## Splitwise Sync (Phase 1: Pull-Only)

`backend/src/modules/splitwise/` pulls a user's Splitwise groups, friends and expenses into
the existing `LedgerGroup`/`LedgerGroupMember`/`LedgerEntry` model — it does not write back to
Splitwise.

- **Token storage**: reuses `OAuthConnection` (provider `splitwise`) rather than a new table.
  Two ways to obtain a token: the standard OAuth authorize/callback flow (`SplitwiseService`,
  state signed with the existing `jwt.secret`), or `POST /splitwise/connect-key` with a
  personal Splitwise API key for apps that have no redirect_uri configured — both land in the
  same connection row, and sync doesn't care which one produced it.
- **Identity**: a synced `LedgerGroup`/`LedgerGroupMember`/`LedgerEntry` carries a `splitwiseId`
  (see the entities and the `InitialSchema` migration). Re-running a sync upserts by that id
  instead of duplicating. A friend-only ("no group") Splitwise expense maps to a `one_to_one`
  `LedgerGroup` keyed by the friend's Splitwise _user_ id, reusing the same column. A
  multi-payer Splitwise expense becomes one `LedgerEntry` per payer, all sharing one
  `splitwiseId` — uniqueness is on `(splitwiseId, paidByMemberId)` together, not `splitwiseId`
  alone (`splitwise-mapper.ts` does the proration and rounding).
- **Read-only enforcement**: `assertGroupNotSplitwiseSynced` (in `common/utils/`) is called from
  every group/entry mutation path in `GroupsService` and `SharedExpensesService` — editing a
  Splitwise-synced group locally is rejected with a 403, since a local edit would just be
  overwritten by the next pull.
- **Scheduling**: a `splitwise` Bull queue (processor `SplitwiseSyncProcessor`) runs
  `SplitwiseSyncService.syncUser`; `SplitwiseCronService` enqueues it for every active
  connection every 30 minutes, and `POST /splitwise/sync` enqueues it on demand.
- **Balances**: after writing entries, sync calls `GroupsService.recalculateMemberBalances`
  (made public for this) instead of re-implementing debt math.

## Feature notes

- **AI Agent Protocol (MCP)** - Spec-compliant MCP (JSON-RPC + OAuth 2.1/PKCE/DCR) at `POST /mcp`, so Claude Desktop/claude.ai can connect as a remote connector; legacy REST shape kept at `/mcp/v1/{tools,call,health}`. See `docs/mcp-protocol.md`.
- **AI sync & edit (Statement Sync + AI Bulk Edit)** - A full page at `/transactions/ai-sync?mode=files|edit` (opened from the Transactions header dropdown "AI sync & edit", or "AI edit" on a selection, which passes the rows as router state; opened directly, edit mode uses the latest transactions), `frontend/src/features/statement-sync/pages/AiSyncPage.tsx`: a Prepare → Review → Apply stepper, summary tiles and a sticky "Apply all" bar, with two modes: "From files" and "Edit transactions" (`AiBulkEditPanel`), plus a shared "Past changes" list. The floating sparkle button on every screen opens the same features as a chat (`AiSyncChat.tsx`): attach many files (+ PDF passwords) → read (`useUploadTasks`/`TaskList` in `UploadTasks.tsx`) → "Compare" combines them and opens `StatementReview` inline; a typed message runs `AiBulkEditPanel` in `chat` mode (finds the rows itself); pasted JSON is read as a file. No revert there; that stays on the full page. The chat history is saved per user in localStorage (`ai-sync-chat:<userId>`, last 50 messages): files as upload ids (rebuilt from the upload history), never the files or passwords; a restored AI edit or review shows "Run again"/"Compare again" instead of re-calling the AI. Once opened, the chat stays mounted while closed, so reads and reviews keep going. Both write to the change history (sources `statement_sync`, `ai_bulk_edit`), so either can be reverted.
- **From files** - The statement mode of AI sync & edit (`?mode=files`; old `?mode=statement` links land here; `UploadFilesPanel.tsx`): drop many PDFs (statements/invoices), images (receipts) or JSON/Excel/CSV at once, with passwords for locked PDFs (tried with passwords saved on accounts and auto-generated guesses; never stored). Each file is read by `POST /statement-sync/uploads` (`statement-uploads.service.ts`: PDF text or image → `AiService.readDocument` with the statement-sync prompt → the statement JSON format) and kept in `document_uploads` (one row per user + file hash, so a re-upload reuses its extraction; "read again" forces a new AI call). Ticked history files are combined in the browser (`combine.ts`: one account per last-4/name — a `wallet` such as UPI Lite by name only, since it prints its linked bank's number; the server's account matching skips last-4/bank for wallets too — the same line from two files kept once, an invoice folded into the statement line that paid it — never merging two lines of one file) into the app's `notion-table` grid at full page width (`CombinedGrid.tsx`: "+" before an amount = money in; Account is a `select` column of the app's accounts, the files' accounts and Unassigned; Items/From file columns are `readonly`; rows are duplicated/deleted from their handle), with optional "AI clean up" (via `POST /ai/bulk-edit`, one-step undo), then sent as one JSON file through the compare → review → apply flow below. With one file ticked it goes straight to compare. A collapsed "Use your own AI or a template" section holds Copy AI prompt, the JSON/Excel templates and a paste box (a pasted reply is added like an uploaded file).
- **Statement Sync** - The compare/review/apply behind "From files" (its prompt is personalised with the user's accounts; one file can cover any number of accounts): review per account what matches, differs, or exists on only one side and apply add/fix/delete. Delete is only offered for app-only rows that no statement vouches for: a row from an invoice/receipt (`source_kind` import_document, `documentRequestId`) or stamped `statementVerification` can still match a line but is never suggested for deletion (`fromStatement` in `statement-matcher.ts`). The prompt also covers invoices/bills/receipts (one expense each; invoice no. → `referenceNumber`, items → `notes`), and an unrecognised account can be created during review (file hints: `type`, `currency`, `openingBalance`). In review, each line to add can get its description/category/notes filled in, and "Auto-detect categories" fills categories via `POST /ai/categorize-bulk`. On apply, every transaction the statement confirms (matched, fixed or added) is stamped `metadata.statementVerification {at,label}`, shown as "Verified by statement" in the transaction drawer. A line with no match whose twin (same amount/direction, within the match window) sits on another account is flagged `elsewhere` (`suggestMoves`), and review offers to move that row here instead of adding a duplicate (`moveTransactionId` on apply). Statement balance: the file's `account.closingBalance`/`closingDate` (or a sheet's running `balance` column, or the opening balance as of the day before the first line) is shown in review against the app's balance for that day, and on apply the account's balance is set to that figure plus everything dated after it (revertible). The same rule (`setBalanceAsOf` / `balanceOn` in `balance-effects.ts`) is used by the PDF statement upload (closing balance or last running balance; card/loan amounts due become negative), MCP `statement_import` (`account.closingBalance`/`closingDate`) and `account_update` (`balance` + `asOf`); `MONEY_RULES.balance` tells every AI that a printed balance is never a transaction. The parser tolerates AI-wrapped JSON, debit/credit columns and accounting amounts, and rejects implausible rows per-row. `backend/src/modules/statement-sync` (file format in `statement-format.ts`, pairing in `statement-matcher.ts`), UI in `frontend/src/features/statement-sync`. Replaced the old reconciliation module.
- **Change History (versioning)** - Generic, revertible log of batch changes: `change_sets` table, `backend/src/modules/change-history` (`record(userId, source, label, changes)`, `POST /change-history/:id/revert` restores the state before a set, undoing newer sets first). Statement Sync records each apply; reuse it for any batch feature. UI: `frontend/src/features/change-history/ChangeHistoryList.tsx` (`source` prop).
- **AI Bulk Edit** - "Edit transactions" mode of AI sync & edit: "Run with AI" sends the prompt to the server AI (`POST /ai/bulk-edit`, returns the raw reply, 10/min) and fills the reply box; or it copies a compact prompt (short refs, not uuids) to paste into any AI (with each row's account/toAccount and rules for card payments → transfers, refunds → negative expenses, fees → notes), then paste its JSON reply back to review. The AI is told to ask instead of guessing (`MONEY_RULES.unclear`): its reply can carry `questions` (shown with an answer box → "Run again with my answers") and `newAccounts` (e.g. an investment platform; created on apply), and `split` (money with people: `{ref, with, group?, myShare?}` — reuses the person's one-to-one / named group or creates it, then `POST /transactions/:id/split`; `MONEY_RULES.people` tells every AI that most payees are merchants and to ask when a name might be a friend) (each field shown old → new with readable labels and a tick box per change, so any one can be skipped; fields the AI echoed unchanged are dropped; after "Run with AI" the raw JSON is collapsed and the review is scrolled into view, and "nothing to change" is said when that's the answer) and apply (if some changes fail, the page stays open: the applied ones leave the review and each failed one shows its reason, so it can be skipped or fixed and applied again). The AI never rewrites `description` (the bank's own text, which statement matching relies on): it sets `name` and `merchantName` instead. A transaction's title is `Transaction.name` (the table's Name column; empty on create it becomes the merchant, else the bank's text); the bank's own text is stored in `metadata.statementText` and is still exposed as `description` (an entity accessor and the API/MCP/statement-format alias, so `repository.create({ description })` drops it — use `statementMeta()`). The same panel runs inline in the transaction drawer as **AI fill** (`autoRun` with a fill-what's-missing instruction), so one transaction gets its name, merchant and category, is turned into a transfer to an investment or card account when it is one, and gets a proposed new account when that account doesn't exist yet. Backed by `POST /transactions/bulk-apply` (`{updates, deleteIds, splits, newAccounts, newCategories}` — one request: `AiBulkApplyService` resolves account/category/group names, creates what's new, applies edits then splits; per-item `errors`/`splitErrors`; each run is saved as a revertible change set) and the MCP tool `transactions_bulk_apply`. Parser in `frontend/src/features/transactions/ai-bulk-edit.ts`.
- **Transfers & Refunds** - A transfer (e.g. paying a credit card from the bank) is ONE row: `accountId` = from, `transferToAccountId` = to; never an expense + income. A refund/cashback is an expense with a negative amount (in the purchase's category), so it nets out of spending/budgets. All balance math goes through `backend/src/modules/transactions/balance-effects.ts`. Statement Sync sees transfers from both sides and suggests pairing card payments (in-file, or converting an existing expense on the other account); a card payment line ("Paid via UPI/BBPS…", `CARD_PAYMENT_PATTERN`) with no other side defaults to a transfer from the bank that last paid that card (or the only bank account), and any other money-in on a card is saved as a refund ("Refund" badge in review). A card's "(Forex Fee = …, GST = …)" suffix is moved from the description to notes. Trading: the "Trading" bulk action on the Transactions page (`TradingModal.tsx`, `POST /transactions/settle-trades`) turns money sent to/received from a broker into transfers with a trading account and, when the trades are closed, books only the net as one profit (income) / loss (expense) on that account; revertible (change source `trading`). Investments: a place you invest (Zerodha, PPF, an FD…) is an account of type `investment`, and paying into it is a transfer bank → that account (the same "Invest / Trading" action; P/L is only offered once money has come back). The AI rule lives in `money-rules.ts` (`investment`: one investment account per app — Groww, CRED, Zerodha — with the product in displayName/notes; ICCL/BSE clearing ACH = a SIP; a missing account is proposed in `newAccounts` together with the moves onto it, not just asked about). `upi` teaches the AI to read Indian UPI/ACH/BBPS lines, `upiLite` makes UPI Lite its own `wallet` account (bank top-up = transfer bank → wallet; Lite payments are expenses on the wallet, never matched against or deleted for the bank statement), and the AI edit prompt carries the user's name so a UPI to themselves becomes a transfer. Investment accounts are listed in their own section and kept out of the spendable total (`summary.investedBalance`, `isInvestmentAccount()`); the Investments page (lots) stays optional, for units/current value. UI: Expense/Income/Transfer/Refund picker in the transaction form, "Add cashback / refund" on an expense's drawer; `frontend/src/features/transactions/utils/transactionKind.ts`.
- **Monthly Review report** - Every user gets a default "Monthly Review" report (created when they have no reports; kind `monthly_summary`, no fixed dates). Report templates store `period: 'month' | 'year'` instead of dates, so a saved report always covers the current period; `GET /reports/:id/preview?month=YYYY-MM` views another month. The monthly summary returns every expense, categories vs last month, and a rule-based health score + suggestions (`backend/src/modules/reports/services/monthly-review.ts`; savings rate 40, spending vs last month 20, budgets kept 25, category spread 15), also printed in the PDF export. `month` also works on any monthly report and on `POST /reports/:id/generate`. UI: Analytics → Reports tab (`frontend/src/features/reports`): saved reports plus an "Add a report" gallery of every template; the viewer (`ReportPreview.tsx`) has the month picker and one chart for any report (`ReportChart.tsx`); Download queues a Bull job and saves the file when it is ready. Every report kind shares one layout: the generator hands out flat `summary` figures and flat `details` rows (sectioned reports add a `section` column), `shared/reports/format.ts` labels/formats values and picks the chart for both the viewer and the exports, and `backend/src/modules/reports/services/report-pdf.ts` draws the PDF (header, figure tiles, health review, chart, sectioned tables, page numbers) in the user's settings currency; Excel gets styled, filterable sheets. A new report kind needs no UI or PDF code.
- **Merchants & brand logos** - `Transaction.merchantName` (`merchant_name`) is the one place a transaction's merchant lives. `TransactionMerchantSubscriber` (`backend/src/database/subscribers/`) runs on every TypeORM save, so every write path (form, API, MCP, Statement Sync, email, import, revert) gets the same result: a known brand is stored by its canonical name ("SWIGGY LIMITED" → "Swiggy"), a missing merchant is read from the description ("UPI/SWIGGY/…" → "Swiggy"), a description edit updates a merchant that came from the old description, and a merchant someone typed in is never overwritten. QueryBuilder `.update()` calls bypass it. Brand lists live in `shared/brands/` (`match.ts` longest whole-word phrase matcher; `merchant-list.json` + `merchants.ts`; `banks.ts`) and are used by both the backend and the frontend (`@shared` alias). Payment apps (Paytm/PhonePe/GPay) are deliberately not merchants, because in UPI descriptions they're the payment app, not who was paid. `merchantName` is accepted by create/update/bulk-apply, the MCP `transaction_create`/`transaction_update`/`transactions_bulk_apply` tools and AI bulk edit, and shown/edited in the transaction form and the drawer. Migration `BackfillTransactionMerchants` filled existing rows and moved receipts' old `metadata.merchantName` into the column. Logos: `frontend/src/lib/brand-logos.ts` turns a match into `frontend/public/logos/{banks,merchants}/<slug>.svg` (runtime-cached by the service worker, not precached, never fetched from a third party at runtime). `AccountIcon` shows the bank logo (from `bankName`, else the account name) or the type icon. `TransactionIcon` shows the merchant logo, else the AI or category icon, else an in/out arrow, in the mobile cards, the drawer and the dashboard's recent activity; the desktop grid has a logo column (`notion-table` `type: 'image'`). Bank SVGs come from github.com/praveenpuglia/indian-banks (slug = IFSC prefix). To add a merchant, add a row to `shared/brands/merchant-list.json`, then run `node scripts/fetch-merchant-logos.mjs` from `frontend/`.
- **Salary Flow** - eight separate default widgets (`salary-*` in `widgetRegistry.ts`, components in `salary-flow/widgets/SalaryFlowWidgets.tsx`: month & account, summary, diagram, transfers, expenses, investments, recent, needs attention; they share `?month=`/`?accountId=` and one cached query) leading the customizable Dashboard (`/`; `/salary-flow` redirects there; reorder/hide/remove/re-add via Customize; layout saved by `PUT /dashboard/preferences` as `{id,type,position,size,visible}`, defaults in `dashboard-preferences.service.ts`) (`frontend/src/features/salary-flow`), backed by `GET /analytics/salary-flow?month=YYYY-MM&accountId=` (`backend/src/modules/analytics/salary-flow.ts`, a pure `buildSalaryFlow`; the response type is in `shared/types/salary-flow.ts`). The salary account is the one picked, else the account with the most income that month. Salary counts only Salary-category income when the account has some (otherwise all its income). "The flow" is the salary account plus every account it transferred to that month: spending (net of refunds, by category via `analytics/category-spend.ts`, or by account) and investing (transfers into investment accounts) are counted on those accounts; remaining = salary − spent − invested. Uncategorised non-transfer rows are listed as "Needs Attention". With no month given, it shows the current month, or last month during the first 5 days (`SHOW_LAST_MONTH_UNTIL_DAY`).
- **Currency preference** - `user_settings.currency` is the one source of truth (server AI/insight text and the UI): NULL until chosen; on first load `Layout.tsx` detects it from the browser time zone/language (`utils/detectCurrency.ts`, nothing leaves the device, falls back to INR) and saves it; the user changes it in Settings → General. The browser's `preferencesStore` only mirrors a freshly fetched value; the insights query key includes the currency.
- **Tracking start & lock date** - Two `user_settings.preferences` days set in Settings → General (`backend/src/modules/transactions/date-window.ts`). `trackingStartDate`: older rows are kept, listed and importable, but never counted. Every calculation read (analytics, insights, dashboard, budgets spent, AI insights, chat totals) goes through `findCounted(repo, options)` (adds `date >= start` to each where clause) or `countedFrom(manager, userId, rangeStart)` (for QueryBuilder/raw SQL); a new calculation must use one of them. Account balances and group ledgers are deliberately not filtered (they hold real money owed/held). `lockedUntil`: rows dated on or before it can't be created, edited (old or new date), deleted or restored (`assertDatesEditable` in create/update/remove/restore); statement/email imports skip locked rows instead of failing (`unlockedOnly`).
- **API Tokens** - Users can create API tokens with scopes (read/write/admin) for AI tool integration

## Design system

Token-first, theme-agnostic design system in `frontend/src/design-system/` (semantic color tokens, variant APIs, spacing scale); see its README.

## Deployment (k3s, manual)

`./scripts/deploy.sh [commit]` (default `origin/main`), run from a machine with SSH to the ideapad → sends the source → builds both images there → loads the app from the new image as a smoke test → `ctr images import` into k3s → database backup → `helm upgrade` with the stored values → `helm test`. Merging to `main` deploys nothing. A failed rollout is rolled back automatically (migrations are not reverted); manual undo: `helm -n fms rollback fms`. Chart: Postgres 18 StatefulSet (PVC), Redis, backend, frontend, Gateway/HTTPRoutes (`fms.<hostname>.local`, self-signed cert), nightly `pg_dump` CronJob (7 kept, `postgres-backups` PVC binds at the first run), NetworkPolicy (only `fms/db-client` pods reach Postgres/Redis). Replaces the old `k8s/` kustomize files and `scripts/deploy-k3s.sh`.

**Neon → k3s import** runs once, as the backend's `import-neon` init container (`files/import.sh`): skipped when `typeorm_migrations` exists; refuses to start on a blank DB with no Neon URL; one-transaction restore; per-table row counts compared with Neon (mismatch → target reset, pod retries). Neon is only read. The `migrate` init container then applies newer migrations. It is a snapshot: writes to Neon after the first deploy are not carried over (Render keeps writing to Neon until switched).

**Release secrets**

- `secrets.neonUrl`, `secrets.encryptionKey` and `secrets.geminiApiKey` live in the Helm release values and are reused by every deploy. DB/Redis/JWT secrets are generated on first install and kept (`helm.sh/resource-policy: keep` + `lookup`).
- `secrets.encryptionKey` must be the **old Render deployment's** `ENCRYPTION_KEY`, not `backend/.env` or the old `k8s/secrets.env` (neither decrypts Neon's data). A wrong key doesn't error: `encryptedTransformer` returns null, silently dropping OAuth tokens, statement passwords and 2FA secrets. Check a candidate key by decrypting a real Neon ciphertext (sha256(key), AES-256-GCM, AAD `fms-encrypted-column`) before deploying.
- Email (password reset, verification) is off until `./scripts/set-mail.sh you@gmail.com` stores an SMTP login in the `fms-mail` secret, which Helm does not manage. Re-run it to change the account.
- The frontend image needs the read-only kit deploy key; the script pipes it to the box for the build and deletes it.

**Gotchas that caused failed builds**

- Image builds hit `ECONNRESET` on this network: both Dockerfiles set npm fetch retries and the deploy script tries each build three times.
- The frontend imports `../shared`, so `frontend/Dockerfile.prod` builds from the repo root (`docker build -f frontend/Dockerfile.prod .`, also in `docker-compose.prod.yml`); root `.dockerignore` must not exclude `frontend`.
- Neon is PostgreSQL 18 and `pg_dump` refuses a newer server: keep `images.postgres` at 18 or higher. Changing the major version on an existing volume needs the volume dropped (fine only while empty).
- `helm --wait` waits for every PVC to bind, but `postgres-backups` (WaitForFirstConsumer) binds only at the first backup run, so it timed out after 30 min with all pods Ready: the deploy uses `kubectl rollout status` instead. New pods are rejected by the network policy for a few seconds, so `backup.sh` waits for `pg_isready` before dumping.
- `helm --atomic` is not used: a failed first install would regenerate the DB password while the Postgres volume keeps the old one.
- Lockfiles must be written with npm 10 (`npx -y npm@10 install --package-lock-only`): npm 11 drops optional peers and `npm ci` in the images rejects the result.
