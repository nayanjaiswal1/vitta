# Enhancement Phases Plan

## Purpose

This plan sequences the next production enhancements for the transaction platform across backend, frontend, mobile, and shared contracts. It assumes the current transaction management implementation is in place and should now be hardened and extended in controlled phases.

## Planning Principles

- Keep backend, web, mobile, and shared models aligned in every phase.
- Do not add surface UX without enforcing backend rules and tests first.
- Prefer durable domain services over growing controller/service blobs.
- Treat collaborative finance, document parsing, and attachments as core platform capabilities rather than optional feature branches.
- Each phase must end with updated docs, verification evidence, and checkpoint progress.

## Phase 1: Hardening And Foundation

Status: in progress

### Goals

- Stabilize the production transaction system already implemented.
- Reduce regression risk before expanding feature breadth.
- Fix repository-level verification gaps that block safe iteration.

### Scope

- Resolve repo lint/config issues affecting backend and frontend verification.
- Add contract tests for shared transaction models.
- Add backend tests for create, update, attachment upload, and chat draft creation.
- Add frontend tests for drawer open/detail rendering and chat transaction card navigation.
- Add mobile tests for transaction chat navigation and detail open flow where test setup allows.
- Add optimistic concurrency/version checks for transaction updates.
- Tighten ownership protection for personal source amount and ownership fields.

### Deliverables

- Green targeted lint/test/build path for transaction-related modules.
- Transaction versioning or conflict detection strategy implemented.
- Documented mutation rules for protected vs collaborative fields.
- Checkpoint and architecture docs updated with hardening decisions.

### Phase 1 implementation notes

- Version-aware transaction updates are now implemented in the backend contract and active web/mobile transaction editing flows touched in this pass.
- Backend update handling now rejects stale versions when supplied and sanitizes reserved ownership/review keys out of arbitrary metadata patches.
- Targeted backend and frontend regression tests now cover transaction conflict handling, attachment persistence, chat pending-review creation, drawer updates, and chat-card navigation.
- Repo-wide frontend TypeScript verification is still blocked by pre-existing errors outside the transaction platform, so Phase 1 remains open until broader verification debt is reduced or isolated.

### Exit Criteria

- Transaction create/update/chat flows are covered by automated regression tests.
- Protected field edits are enforced in backend policy code.
- Transaction work can be iterated without relying only on manual QA.

## Phase 2: Collaborative Balance And Settlement Engine

Status: in progress

### Goals

- Move from partial collaboration support to Splitwise-grade collaborative accounting.

### Scope

- Introduce canonical balance engine for shared, group, and family scopes.
- Support equal, exact, percentage, and shares/weights splits consistently.
- Add per-participant payable/receivable computation.
- Add settlement recommendation logic and manual settlement recording.
- Support partial settlement, carry-forward balance, and reopened balances.
- Add stronger participant identity model for users, contacts, and ad hoc participants.
- Expand audit history for collaboration changes.

### Deliverables

- Backend collaboration/balance service with deterministic calculations.
- Web settlement and split editing UX upgraded beyond current drawer controls.
- Mobile settlement actions and balances surfaced in native detail screens.
- Shared types updated for balances, obligations, and settlement records.

### Phase 2 implementation notes

- Added a canonical transaction collaboration engine in the transaction module to normalize participants, compute equal/exact/percentage/shares splits, derive outstanding balances, and generate settlement suggestions.
- Added transaction-level settlement recording so collaborative transactions can append immutable settlement records without rewriting protected source facts.
- Web and mobile transaction detail surfaces now render computed balance summaries, suggested settlements, and recorded settlement history from backend-derived collaboration payloads.
- Legacy `groups` and `shared-expenses` services now project their balance caches and settlement suggestions through the same canonical collaboration engine instead of maintaining separate calculators.
- Remaining Phase 2 work is broader product-surface convergence on the canonical collaboration contract, especially around legacy mobile/shared-finance flows and participant identity richness.

### Exit Criteria

- Any collaborative transaction can produce a correct outstanding-balance state.
- Settlements reconcile balances without mutating protected source facts.
- Audit history explains collaboration changes clearly.

## Phase 3: Parsing, Review, And Document Intelligence

### Goals

- Make invoice and receipt ingestion reliable, reviewable, and extensible.

### Scope

- Add provider fallback orchestration and user/provider preference enforcement.
- Add parse confidence thresholds and low-confidence review queue.
- Add document provenance for extracted fields.
- Add deduplication by hash and near-duplicate detection.
- Add correction feedback loop to improve normalization and categorization.
- Add preview metadata, thumbnails, and document lifecycle management.
- Improve OCR preprocessing and line-item extraction quality.

### Deliverables

- Parsing orchestration service with provider fallback rules.
- Review inbox for low-confidence or incomplete parsed transactions.
- Attachment/document metadata model extended for provenance and confidence.
- Better document summary and traceability in transaction detail.
- Document processing now records file hashes for duplicate detection, stores document provenance + summary data, and surfaces review queue APIs for low-confidence responses.

### Exit Criteria

- Low-confidence parses do not silently become trusted confirmed transactions.
- Users can understand where parsed values came from and correct them safely.
- Provider changes do not require feature-layer rewrites.

## Phase 4: Secure Attachment Platform And Storage Evolution

### Goals

- Make attachment handling production-grade for scale, security, and cloud deployment.

### Scope

- Implement S3-compatible storage provider under the existing abstraction.
- Add signed URL strategy and attachment access control.
- Add deletion lifecycle, orphan cleanup, and retention rules.
- Add malware scanning and file validation pipeline hooks.
- Add thumbnail/preview generation pipeline.
- Add environment-driven provider selection and migration notes.

### Deliverables

- Local and S3 providers behind one storage contract.
- Secure attachment access patterns documented and implemented.
- Runtime/deployment config documented for local and object storage.

### Phase 4 implementation notes

- Introduced a configuration-driven storage provider abstraction, enabling toggling between local disk and S3 without code changes for consumers.
- S3 uploads now store signed URLs, enforce bucket/endpoints from env vars, and allow clean deletions via provider metadata.

### Exit Criteria

- File access does not depend on hardcoded local assumptions.
- Attachments can move to object storage without feature code changes.
- Access and cleanup rules are enforceable operationally.

## Phase 5: Chat And Conversational Finance Upgrade

### Goals

- Turn the current guided chat flow into a more capable transaction assistant.

### Scope

- Add richer intent handling for settlement, reimbursement, lend, borrow, and family flows.
- Support resumable drafts across devices with explicit draft states.
- Add editable assistant-created draft summaries before confirmation.
- Add conversational commands for corrections and split updates.
- Add voice/photo-first capture roadmap hooks if platform support exists.
- Improve chat card payloads with review/balance/action context.

### Deliverables

- Expanded chat orchestration state machine.
- Better follow-up question generation and correction handling.
- Web and mobile chat surfaces aligned to the same conversation contract.

### Exit Criteria

- Chat can safely guide users through complex collaborative finance creation.
- Draft and pending-review states remain understandable and recoverable.

## Phase 6: Advanced UX, Search, And Productivity

### Goals

- Make transaction management materially faster for daily heavy use.

### Scope

- Add advanced filters, saved views, and review inboxes.
- Add bulk actions for categorize, confirm, export, archive, and delete.
- Add richer detail diff views and activity exploration.
- Add mobile quick actions, offline drafts, and push notification hooks.
- Add merchant normalization UX and duplicate handling surfaces.
- Add high-value dashboard summaries for review and settlement states.

### Deliverables

- Power-user transaction list UX on web.
- Mobile-native productivity actions.
- Better review workflows for pending and parsed items.

### Exit Criteria

- Users can process high transaction volume efficiently on web and mobile.

## Phase 7: Analytics, Reliability, And Operations

### Goals

- Improve trust, observability, and decision support.

### Scope

- Add analytics for spending, balances, settlement velocity, and parse quality.
- Add anomaly and duplicate detection signals.
- Add performance instrumentation for uploads, chat, parse, and list queries.
- Add load and endurance tests for key transaction paths.
- Add consistency repair jobs and operational tooling.
- Add CI guardrails for model drift and contract mismatches.

### Deliverables

- Transaction platform dashboards and operational metrics.
- CI coverage for contract drift and critical workflows.
- Repair and monitoring hooks for production support.

### Exit Criteria

- The system is observable, supportable, and measurable at production scale.

## Recommended Order

1. Phase 1
2. Phase 2
3. Phase 3
4. Phase 4
5. Phase 5
6. Phase 6
7. Phase 7

## Phase Execution Template

For every phase:

1. Re-read `AGENTS.md` and `docs/transaction-system-checkpoint.md`.
2. Review existing code before editing.
3. Update this plan and the checkpoint with exact scope being executed.
4. Implement backend, shared, web, and mobile changes in that order unless the phase is backend-only.
5. Add or update automated tests for changed behavior.
6. Run verification and report pass/fail clearly.
7. Commit only the intended phase changes.

## Notes

- Do not mix unrelated workspace changes into phase commits.
- If architecture assumptions change, update `docs/architecture.md` and `docs/data-model.md` in the same phase.
- If a phase uncovers foundational gaps, fix them before layering more UX.
