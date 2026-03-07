# Transaction Data Model

## Canonical Enums

### Transaction lifecycle

- `draft`
- `pending_review`
- `confirmed`
- `settled`
- `cancelled`

### Transaction scope

- `personal`
- `shared`
- `group`
- `family`
- `lend`
- `borrow`

### Transaction direction

- `income`
- `expense`
- `transfer`

### Payment mode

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

### Split method

- `equal`
- `exact`
- `percentage`
- `shares`

## Canonical Transaction Shape

Core fields:

- `id`
- `version`
- `description`
- `amount`
- `currency`
- `direction`
- `scope`
- `status`
- `paymentMode`
- `date`
- `ownerUserId`
- `accountId`
- `categoryId`
- `notes`
- `source`
- `sourceType`
- `sourceId`
- `reviewRequired`
- `reviewNotes`

Attachments:

- `attachments[]`
  - `id`
  - `fileName`
  - `mimeType`
  - `storageKey`
  - `url`
  - `documentId`
  - `documentType`

Document summary:

- `documentSummary`
  - `merchantName`
  - `invoiceNumber`
  - `documentDate`
  - `subtotal`
  - `tax`
  - `tip`
  - `discount`
  - `total`
  - `currency`
  - `paymentMode`
  - `lineItems[]`
  - `provider`
  - `confidence`
  - `requestId`
  - `responseId`

Collaboration:

- `collaboration`
  - `contextType`
  - `contextId`
  - `payerParticipantId`
  - `splitMethod`
  - `participants[]`
  - `totals`
  - `balanceSummary`
  - `settlementRecords[]`
  - `settlementSuggestions[]`

Activity:

- `activity[]`
  - `id`
  - `action`
  - `actorUserId`
  - `description`
  - `createdAt`
  - `changes`

## Participant Model

Each participant is modeled as:

- `id`
- `kind`: `user` | `contact` | `ad_hoc`
- `userId?`
- `contactId?`
- `displayName`
- `isOwner`
- `isPayer`
- `shareValue?`
- `owedAmount`
- `paidAmount`
- `netBalance`
- `settlementStatus`
- `protectedFields[]`

## Balance Summary Model

- `balanceSummary`
  - `participants[]`
    - `participantId`
    - `displayName`
    - `paidAmount`
    - `owedAmount`
    - `netBalance`
    - `outstandingBalance`
    - `payable`
    - `receivable`
  - `totalOutstanding`
  - `totalReceivable`
  - `totalPayable`
  - `settlementCount`
  - `isSettled`

Aggregate ledger rule:

- group and shared-expense balance caches are compatibility projections derived from the same canonical participant ledger model
- settlement rows remain append-only records and are translated into settlement records during balance recomputation

## Settlement Model

- `settlementRecords[]`
  - `id`
  - `fromParticipantId`
  - `toParticipantId`
  - `amount`
  - `currency`
  - `note`
  - `recordedByUserId`
  - `recordedAt`

- `settlementSuggestions[]`
  - `fromParticipantId`
  - `toParticipantId`
  - `amount`
  - `currency`

## Ownership Rules

Protected core fields:

- `amount`
- `ownerUserId`
- `direction`
- `accountId`

Collaborative fields that may be edited with permission:

- splits
- participants
- settlement state
- notes
- category
- attachments
- review state

Mutation protocol:

- update clients should send the last-read `version` with transaction mutations
- backend rejects stale versions when provided and keeps the persisted row version authoritative
- reserved lifecycle and ownership keys are not trusted from arbitrary metadata patches

## Chat Card Payload

- `kind: 'transaction_card'`
- `transactionId`
- `title`
- `subtitle`
- `amount`
- `currency`
- `status`
- `scope`
- `participantsSummary`
- `deepLink`

## Persistence Notes

The current backend schema is incomplete for the full model. Near-term implementation uses:

- transaction table core fields
- transaction metadata for canonical extension fields
- document-processing request/response tables for parsing provenance
- audit log table for activity timeline
- existing group/shared/lend-borrow tables where linkage already exists

Future migration work should promote stable metadata fields into first-class columns once schema changes are scheduled.
