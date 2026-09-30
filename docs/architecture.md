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
  `LedgerGroup` keyed by the friend's Splitwise *user* id, reusing the same column. A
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
