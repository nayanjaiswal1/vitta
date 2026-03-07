# Fix Plan: Unified Transaction Ingestion

Date: 2026-03-07

This plan is reasoning only. No production code changes are included in this phase.

## Objectives

- Establish one backend transaction ingestion source of truth for both statement and invoice flows.
- Isolate parsers from business logic.
- Force parsed output through a normalization layer before any DB write.
- Make all financial writes atomic.
- Add idempotency so the same document or ingestion draft cannot create duplicate transactions.
- Preserve document -> parse response -> transaction traceability.

## Target Architecture

1. Introduce a backend ingestion service as the sole write entry point.
   - Responsibility:
     - Accept normalized document-derived transaction candidates
     - Validate account ownership and normalized fields
     - Enforce idempotency
     - Create transactions through one internal persistence path
     - Create invoice expense-side linkage in the same DB transaction
     - Persist document linkage metadata

2. Split parsing from business logic.
   - Parsers only extract document facts.
   - A normalization layer converts parser output into stable ingestion DTOs.
   - Business rules such as account resolution, dedupe, and transaction type selection live in ingestion services, not parser services.

3. Convert both flows to server-confirmed ingestion.
   - Statement upload:
     - Upload -> parse -> normalize -> ingest -> return created transaction summary
   - Invoice upload:
     - Upload -> parse -> normalize -> create durable ingestion draft
     - Confirm draft -> ingest transaction + expense atomically

## Exact Files Expected To Change

Backend core:

- `backend/src/modules/document-processing/document-processing.service.ts`
- `backend/src/modules/document-processing/document-processing.controller.ts`
- `backend/src/modules/document-processing/dto/process-statement-with-password.dto.ts`
- `backend/src/modules/document-processing/document-processing.processor.ts`
- `backend/src/modules/import/import.module.ts`
- `backend/src/modules/import/bank-statement-parser.service.ts`
- `backend/src/modules/import/statement-parsing/statement-normalizer.service.ts`
- `backend/src/modules/import/statement-parsing/statement-parsing-pipeline.service.ts`
- `backend/src/modules/transactions/transactions.service.ts`
- `backend/src/modules/transactions/transaction-import.service.ts`
- `backend/src/modules/transactions/transactions.controller.ts`
- `backend/src/modules/transactions/dto/transaction.dto.ts`
- `backend/src/modules/chat/chat.service.ts`
- `backend/src/modules/chat/chat.controller.ts`
- `backend/src/modules/chat/dto/chat.dto.ts`
- `backend/src/database/entities/document-processing-request.entity.ts`
- `backend/src/database/entities/document-processing-response.entity.ts`
- `backend/src/database/entities/transaction.entity.ts`

Backend tests:

- `backend/src/modules/document-processing/document-processing.service.spec.ts`
- `backend/src/modules/transactions/transactions.service.spec.ts`
- `backend/src/modules/chat/chat.service.spec.ts`
- New ingestion-focused tests if needed

Frontend:

- `frontend/src/components/statements/StatementUpload.tsx`
- `frontend/src/components/statements/TransactionBulkImport.tsx`
- `frontend/src/pages/StatementDetailPage.tsx`
- `frontend/src/features/accounts/components/StatementsTab.tsx`
- `frontend/src/pages/AccountStatementsPage.tsx`
- `frontend/src/components/ai-chatbot/AIChatbot.tsx`
- `frontend/src/components/ai-chatbot/ChatMessages.tsx`
- `frontend/src/components/ai-chatbot/ExtractedDataCard.tsx`
- `frontend/src/services/api.ts`

Possible schema/migration files:

- New migration if transaction/document linkage or invoice-ingestion state needs persisted idempotency fields

## Order Of Modifications

1. Add the normalized ingestion model and idempotency model.
   - Define normalized statement/invoice candidate DTOs.
   - Define document-level and candidate-level idempotency keys.

2. Add the backend ingestion service.
   - One service for document-derived transaction creation.
   - One internal method for canonical transaction persistence.

3. Refactor statement parsing to use normalization.
   - Wire `statement-normalizer` and `statement-parsing-pipeline` into the statement path.
   - Preserve parser provenance separately from provider provenance.

4. Refactor statement upload flow.
   - Statement upload writes transactions server-side.
   - Remove the manual bulk-import path as the primary creation mechanism.
   - Keep detail UI as review/visibility only, or convert it to a re-import safe review mode backed by persisted ingestion results.

5. Refactor invoice upload flow.
   - Backend returns a durable ingestion draft ID, not only raw extracted data.
   - Backend confirm endpoint creates transaction + expense atomically.
   - Frontend confirm action submits the draft ID, not a raw transaction body.

6. Remove duplicate transaction creation logic.
   - Replace `TransactionImportService` direct writes.
   - Replace `ChatService.executeCreateTransaction` direct repository writes.
   - Ensure chat invoice flow and statement flow both call the same service.

7. Fix frontend API consumer drift.
   - Align all statement/document consumers with the unwrapped API client contract.

8. Add regression tests and run verification.

## Services To Centralize

- New or expanded canonical service:
  - `TransactionsService` or a dedicated `TransactionIngestionService`
- Centralized responsibilities:
  - account validation
  - normalized input validation
  - dedupe/idempotency checks
  - transaction creation
  - document linkage metadata
  - expense linkage for invoice flow
  - balance updates
  - audit side effects

## Duplicate Logic To Remove

- `TransactionImportService.bulkImport` direct repository transaction creation
- `ChatService.executeCreateTransaction` direct repository transaction creation
- Frontend-only invoice confirmation transaction creation in `AIChatbot.tsx`
- Statement-specific parser orchestration that duplicates the normalization pipeline

## Single Source Of Truth For Transaction Creation

Required end state:

- Both document ingestion flows call one backend service method for financial writes.
- That service is the only place allowed to:
  - persist `Transaction`
  - update account balance for ingestion-created transactions
  - attach document linkage metadata
  - enforce idempotency for ingestion

## Schema Changes If Required

Likely additions:

- `DocumentProcessingRequest.fileHash` must also be populated for statement uploads
- Persisted ingestion status/draft metadata for invoice confirmation
- Stable document linkage metadata on `Transaction.metadata` or explicit columns for:
  - `documentRequestId`
  - `documentResponseId`
  - ingestion fingerprint
- If the invoice “expense” write targets a distinct table, add explicit linkage column(s) between transaction and that expense record

## Blast Radius Analysis

Backend APIs depending on modified services:

- `POST /document-processing/process-statement`
- `GET /document-processing/job/:jobId`
- `GET /document-processing/history`
- `GET /document-processing/:id`
- `DELETE /document-processing/:id`
- `POST /chat/upload-document`
- Any chat transaction-confirm flow endpoint added during the fix
- `POST /transactions`
- `POST /transactions/bulk-import` if retained in any reduced form

Backend modules with coupling risk:

- `chat`
- `document-processing`
- `transactions`
- `import`
- `accounts`
- Possibly `email`, `groups`, and `shared-expenses` because transaction creation centralization can affect source metadata or shared write contracts

Frontend components consuming affected APIs:

- `StatementUpload`
- `StatementDetailPage`
- `StatementsTab`
- `AccountStatementsPage`
- `AIChatbot`
- `ChatMessages`
- `ExtractedDataCard`

DTO/type consumers likely to change:

- `ProcessStatementWithPasswordDto`
- `ProcessDocumentDto` in chat
- `CreateTransactionDto` only if document linkage becomes explicit there
- Frontend chat upload/confirm response types
- Statement history/detail response assumptions

## Implementation Constraints To Preserve

- No broken imports
- No temporary duplicate transaction creation paths left behind
- No frontend flow that can write a transaction without a backend idempotent command
- No deletion of statement-linked transactions outside canonical reversal/audit handling
- No parser-specific business logic in parser classes once refactor is complete

## Verification Strategy

Backend:

- Statement re-upload with same file does not create duplicate transactions
- Statement delete with `deleteTransactions=true` reverses balances correctly
- Invoice upload confirm is idempotent
- Invoice confirm creates transaction + expense linkage in one DB transaction
- All writes preserve document request/response linkage

Frontend:

- Statement history/detail pages use unwrapped API responses correctly
- Statement upload no longer depends on unsupported override fields
- Invoice confirm sends draft/command identifiers, not raw mutable transaction payloads

Residual risk to watch during implementation:

- Existing non-document transaction creators in chat, email, groups, and import modules may still bypass the canonical service. Any touched file in those areas must have all consumers reviewed before merge.
