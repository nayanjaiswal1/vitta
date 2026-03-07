# Chat Transaction Flow

## Creation Modes

- text-driven
- document-driven
- mixed text + document

## State Machine

### 1. Intake

Capture:

- message text
- optional file
- provider preference

### 2. Extraction

Produce a draft payload with:

- amount
- description
- date
- merchant
- payment mode
- scope hint
- participants hint
- category hint

### 3. Validation

Required fields for a fully confirmed transaction:

- amount
- direction
- date
- account
- scope

Additional required fields by scope:

- `shared` / `group` / `family`: participants and split method
- `lend` / `borrow`: counterparty

### 4. Guided follow-up

Assistant asks only for missing fields, in this order:

1. amount and direction
2. account / payment mode
3. scope
4. participants / counterparty
5. split method
6. category

### 5. Persist

If required fields are still missing but a useful draft exists:

- create transaction as `pending_review`

If fields are complete:

- create transaction as `confirmed`

### 6. Emit result

Assistant returns:

- confirmation text
- transaction card payload
- review guidance if pending

## Conversation Metadata

Persist draft state in conversation metadata:

- `draftTransaction`
- `missingFields`
- `lastDocumentRequestId`
- `lastDocumentResponseId`
- `providerPreference`
- `createdTransactionIds`

## Safety Rules

- Do not silently rewrite owner-protected core fields from collaborator follow-up.
- If the model is uncertain, mark the transaction `pending_review`.
- Preserve document provenance references on every document-driven creation.
