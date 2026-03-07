# Transaction System Production Checkpoint

## Purpose

This document is the working checkpoint for the end-to-end implementation of the production-ready transaction management system across:

- Backend API
- Shared domain models
- React web app
- Expo React Native mobile app

It is the execution source of truth for architecture decisions, work status, and implementation sequencing.

## Product Direction Confirmed

- This is not an MVP. Build for production-ready behavior and extensibility.
- Invoice and receipt parsing must store only data that is referable from the source document and useful for expense tracking, usage analysis, and money-management calculations.
- Document parsing provider must be user-configurable.
- Payment modes should support a broad production-grade set.
- Expense tracking should support all practical expense types and collaborative modes.
- Shared expense behavior should feel like Splitwise.
- Family expenses may be implemented through the existing household model.
- Attachments should use a storage abstraction with local storage active now and easy switching to S3-compatible storage later.
- The system should compute balances/settlements across collaborative contexts.
- Collaborative permissions should allow broader edits, but a user's own source transaction amount/ownership must not be silently rewritten by others.
- Chat-created transactions should save as pending review when needed.
- Audit/history expectations should be similar to Splitwise.

## Ownership Decisions Taken

These decisions are owned by implementation unless explicitly changed later.

### Domain strategy

- `family` will be implemented on top of `households`, not as a separate parallel domain.
- Core transaction scope will be modeled separately from analytics/use-case classification.
- Collaborative expenses will unify around a canonical expense participation model rather than duplicating the same logic across `shared`, `group`, and `family`.
- `lend` and `borrow` will remain first-class financial records and link back to source transactions where needed for navigation and auditability.

### Chat strategy

- Chat will support both document-driven and text-driven transaction creation.
- Chat will be a persisted server-side conversation flow.
- Chat responses will include clickable transaction cards that open transaction detail.
- Chat-created transactions can be created in `pending_review` state until key fields are confirmed.

### Storage strategy

- Introduce a storage provider interface.
- Active provider: local filesystem.
- Planned provider boundary: S3-compatible object storage without feature-level code changes.

### UX strategy

- Web transaction detail: right-side drawer for view, dedicated edit surface for modification.
- Mobile transaction detail: full-screen detail with fast actions; bottom sheet may be used for lightweight actions, not primary deep detail.
- Transaction list must support opening full detail quickly from list and from chat.

## Current Codebase Reality

### Already present

- NestJS backend with transaction, chat, document-processing, groups, lend-borrow, and households modules.
- React web app with transaction CRUD and an existing chatbot UI.
- Expo React Native mobile app with transaction list/detail/add/edit screens.
- Existing persisted chat conversation/message entities.
- Existing document-processing and statement-processing infrastructure.

### Gaps requiring refactor

- Shared transaction types are not aligned with backend transaction variants.
- Web chat flow is incomplete for production transaction creation.
- Mobile lacks the requested chat-based transaction creation experience.
- Transaction detail UX does not yet follow the desired drawer/detail pattern consistently.
- Collaborative transaction semantics are spread across multiple modules without a unified production model.
- Household-based family transaction behavior is only partially wired.
- Attachment handling is not yet abstracted behind a swappable storage layer.
- Review/pending state for AI-created transactions is not modeled cleanly end to end.

## Production Feature Set To Implement

## 1. Transaction Domain

- Create and update transactions.
- Support attachments/invoices/receipts.
- Parse uploaded documents into structured finance data.
- Categorize transactions.
- Support personal expenses.
- Support shared expenses.
- Support group expenses.
- Support family expenses through households.
- Support lend and borrow records linked to transaction activity.
- Support transaction list and detail navigation from all entry points.
- Support transaction review state for AI/chat/document-created entries.

## 2. Chat Transaction Creation

- WhatsApp-like message layout:
  - user messages on the right
  - system/assistant messages on the left
- Accept pasted text and uploaded invoice/receipt documents.
- Parse document or text.
- Ask follow-up questions for missing fields:
  - account/payment mode
  - expense scope
  - participants
  - split method
  - category
  - settlement linkage where relevant
- Create transaction or collaborative expense object(s).
- Emit a clickable transaction card in chat.
- Open transaction detail from chat card.
- Save incomplete/confidently parsed items as `pending_review` when required.

## 3. Collaborative Finance

- Shared-expense experience aligned with Splitwise-style usage.
- Mixed participants support:
  - registered users
  - contacts
  - ad hoc participants if needed through contact abstraction
- Split methods:
  - equal
  - exact
  - percentage
  - shares/weights
- Track payer, beneficiaries, settlements, balances, and outstanding dues.
- Cross-scope balance views where feasible.
- Family expenses layered on households with permissions and audit visibility.

## 4. Permissions and Audit

- Personal source transaction ownership protections.
- Collaborative edits allowed for shares, settlement state, and allowed metadata.
- Group/family admins can manage collaborative expense structures within policy.
- Immutable activity history for meaningful changes:
  - amount
  - payer
  - participants
  - splits
  - settlement
  - notes
  - attachments
  - review state

## 5. Attachment and Parsing Platform

- Swappable storage provider.
- Local provider implemented now.
- S3-compatible provider contract prepared now.
- Parsing provider preference per user.
- Only persist document-derived fields that are useful for finance workflows and traceable to source material.

## Canonical Implementation Assumptions

These will be used unless contradicted later.

### Payment mode enum

- `cash`
- `credit_card`
- `debit_card`
- `bank_transfer`
- `upi`
- `wallet`
- `net_banking`
- `auto_debit`
- `cheque`
- `bnpl`
- `crypto`
- `other`

### Transaction lifecycle

- `draft`
- `pending_review`
- `confirmed`
- `settled`
- `cancelled`

### Core transaction scope

- `personal`
- `shared`
- `group`
- `family`
- `lend`
- `borrow`

Additional business descriptors such as bill/subscription/travel/reimbursement will be modeled as subtype metadata or tags where appropriate rather than exploding the primary scope enum.

## Parallel Execution Lanes

This replaces the idea of "multiple agents" with explicit implementation lanes that can be executed independently and synchronized through this checkpoint.

### Lane A: Shared domain and backend data model

- Normalize shared types with backend entities.
- Introduce missing enums and review state.
- Define canonical collaborative expense model.
- Add linkage model between transactions, chat artifacts, document artifacts, and collaborative records.

### Lane B: Backend services and APIs

- Refactor transaction module for production scope.
- Add review workflow and activity history.
- Unify collaborative transaction orchestration.
- Improve chat orchestration for guided transaction creation.
- Add storage abstraction and providers.
- Expose APIs needed by web and mobile consistently.

### Lane C: Web application

- Refactor transaction list/detail UX to drawer-based view flow.
- Add transaction detail entry from list and chat.
- Rebuild chat transaction flow to guided production behavior.
- Add pending review and collaborative editing surfaces.

### Lane D: Mobile application

- Align mobile transaction detail behavior with shared domain rules.
- Add chat-based transaction creation flow.
- Add collaborative transaction handling and review actions.
- Keep behavior consistent with web while using mobile-native interaction patterns.

### Lane E: Verification and hardening

- Add regression tests around core transaction creation/update.
- Add tests for collaborative split/balance behavior.
- Add tests for chat-guided transaction creation state flow.
- Validate storage abstraction and migration safety.

## Execution Checklist

## Phase 1: Planning docs

- [x] Create `docs/architecture.md`
- [x] Create `docs/mobile-ui-plan.md`
- [x] Create `docs/web-ui-plan.md`
- [x] Create `docs/chat-transaction-flow.md`
- [x] Create `docs/data-model.md`
- [x] Create `docs/feature-roadmap.md`

## Phase 2: Model and API correction

- [x] Audit shared types vs backend entities
- [x] Introduce canonical transaction scope/status/payment-mode enums
- [x] Define collaborative expense aggregate and linkages
- [x] Define review-state and activity-history structures
- [x] Add or refactor backend DTOs/entities/services/controllers

## Phase 3: Chat and document flow

- [x] Refactor backend chat orchestration into guided multi-step flow
- [x] Support text-based and document-based creation
- [x] Add pending review creation path
- [x] Add transaction card payloads for chat responses
- [x] Ensure parsing provider is user-selectable

## Phase 4: Web UX

- [x] Refactor transaction list to open detail drawer
- [x] Implement full transaction detail drawer
- [x] Wire chat cards to transaction detail drawer
- [x] Add collaborative split and settlement UI
- [x] Add pending-review indicators and review actions

## Phase 5: Mobile UX

- [x] Align mobile transaction detail with canonical model
- [x] Add chat transaction creation flow
- [x] Add review actions and collaborative actions
- [x] Link chat-created transaction cards/details

## Phase 6: Hardening

- [x] Add/update tests
- [x] Run lint/build/test for backend
- [x] Run lint/build/test for frontend
- [x] Validate mobile TypeScript and navigation flow
- [x] Update this checkpoint with completed status

## Status

- Checkpoint created: complete
- Architecture docs created: complete
- Implementation started: complete
- Verification completed: partial

## Progress Update

### Completed in this pass

- Migrated legacy `groups` and `shared-expenses` balance recomputation onto the canonical transaction collaboration engine so those modules no longer maintain independent settlement suggestion math.
- Replaced incremental group-member balance mutation with full ledger recomputation from persisted transactions and settlement rows, improving correctness after edits/deletes and reducing drift risk.
- Recomputed shared-expense participant balance caches through the same canonical ledger path, including settlement-row translation.
- Corrected the web group detail balance tab to call the settlement-suggestions endpoint instead of treating raw member balances as settlement recommendations.
- Phase 2 balance-engine implementation started with a canonical transaction collaboration service in the backend transaction module.
- Added deterministic split normalization for `equal`, `exact`, `percentage`, and `shares` methods, plus computed payable/receivable balances and settlement suggestions.
- Added transaction-level settlement recording with audit logging so collaborative balances can be reduced without rewriting the original transaction amount facts.
- Extended shared transaction collaboration contracts with balance summaries, settlement suggestions, settlement records, and participant share values.
- Updated web and mobile transaction detail surfaces to render computed balances, recommended settlements, and recorded settlement history from the backend model.
- Phase 1 hardening executed against the existing transaction platform rather than assuming earlier checklist items were sufficient.
- Added explicit transaction `version` handling to the shared/backend contract and surfaced versioned transaction updates in active web and mobile edit flows.
- Added backend stale-write detection for transaction updates and stripped reserved ownership/review fields from free-form metadata patches to prevent policy bypass.
- Added backend regression coverage for transaction version conflicts, metadata sanitization, attachment persistence, and chat-driven pending-review transaction creation.
- Added frontend regression coverage for transaction drawer rendering/versioned collaboration updates and chat transaction-card navigation.
- Added planning and architecture documents for backend, web, mobile, chat, and data model.
- Expanded shared transaction contracts to include lifecycle, scope, payment mode, document summaries, collaboration metadata, attachments, activity, and chat transaction cards.
- Added backend storage abstraction with local provider and future S3 boundary.
- Added a configurable S3 storage provider that emits signed URLs and lets attachment clients request cleanup or delivery without further server changes.
- Refactored transaction APIs to emit enriched canonical transaction payloads with activity history and document summaries.
- Added transaction attachment upload and bulk delete backend endpoints.
- Refactored chat transaction creation into draft-aware guided creation with `pending_review` support and clickable transaction cards.
- Added web drawer-based transaction detail opened from list and chat.
- Added collaborative split editing and settlement actions in the web transaction drawer.
- Added mobile transaction chat screen and upgraded mobile transaction detail to the canonical model.
- Fixed backend transaction service tests to match the refactored service dependency graph.
- Document processing now records file hashes to prevent duplicate uploads, stores document summary/provenance metadata on responses, and creates review queue entries for low-confidence parses with dedicated APIs for listing and resolving those reviews.

### Verification results

- `backend`: `npm test -- --runInBand src/modules/transactions/transaction-collaboration.service.spec.ts src/modules/groups/groups.service.spec.ts src/modules/shared-expenses/shared-expenses.service.spec.ts` passed.
- `backend`: `npm test -- --runInBand src/modules/transactions/transaction-collaboration.service.spec.ts src/modules/transactions/transactions.service.spec.ts` passed.
- `backend`: `npm test -- --runInBand src/modules/transactions/transactions.service.spec.ts src/modules/chat/chat.service.spec.ts` passed.
- `backend`: `npm run build` passed.
- `backend`: `npx jest src/modules/transactions/transactions.service.spec.ts --runInBand` passed.
- `frontend`: `npx vitest run src/features/transactions/components/TransactionDetailDrawer.spec.tsx` passed.
- `frontend`: `npx vitest run src/features/transactions/components/TransactionDetailDrawer.spec.tsx src/components/ai-chatbot/ChatMessages.spec.tsx` passed.
- `frontend`: `npm run build` passed.
- `mobile`: `npx tsc --noEmit` passed.

### Remaining gaps

- The canonical collaboration engine now powers transaction, group, and shared-expense balance math, but legacy group/shared-expense APIs and mobile flows still expose older surface contracts and need broader contract consolidation.
- `frontend` repo-wide `npm run typecheck` is still failing in many pre-existing modules outside this phase. Phase 1 improved transaction regression safety but did not resolve the broader TypeScript debt across admin, investments, settings, reports, and other feature areas.
- Broader backend and frontend automated coverage is still limited outside the focused transaction path that was updated here.
- Public attachment serving is implemented for local storage in application runtime, but production CDN/object-storage rollout still needs deployment configuration when S3 is enabled.

## Notes for Ongoing Work

- Do not preserve weak existing design if it conflicts with the production architecture.
- Refactor rather than layer more ad hoc flows on top of current chat/transaction logic.
- Keep platform behavior consistent by pushing domain rules into shared contracts and backend orchestration.
- Prefer durable abstractions now for storage, chat state, and collaborative expense modeling to avoid another rewrite later.
- Before widening later phases, keep propagating version-aware transaction mutations to remaining secondary web surfaces so optimistic conflict protection is consistently exercised.
- Next Phase 2 work should converge legacy group/shared-expense product surfaces and mobile flows onto the canonical collaboration contract now that the underlying ledger math is unified.
