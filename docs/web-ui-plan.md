# Web UI Plan

## Primary Experience

Transactions remain list-first. Detail opens in a right-side drawer from:

- transaction list
- chat transaction card
- any transaction deep link

Editing is not the drawer’s primary responsibility. The drawer is for read, review, audit, and quick actions.

## Required Surfaces

### Transactions page

- searchable and filterable list
- status badge for `pending_review`
- scope badge
- attachment indicator
- collaborator summary
- quick actions

### Detail drawer

- summary header
- amount, category, account, payment mode, date
- review state banner
- document-derived summary
- split summary and balances
- linked chat/document provenance
- audit timeline
- action footer

### Edit flow

- open as modal or dedicated form
- preserve canonical shared fields
- show protected-field hints when editing collaborative transactions

### Chat integration

- WhatsApp-like transcript
- clickable transaction cards
- follow-up chips/buttons for missing fields
- inline review messaging when transaction saved as `pending_review`

## UX Rules

- Drawer state must be URL-driven.
- Chat card click should update the same transaction detail query state as list click.
- `pending_review` items must be visually obvious.
- Document extraction should never auto-hide provenance.

## Delivery Order

1. Introduce canonical list item rendering.
2. Add drawer shell and shared transaction detail panel.
3. Wire list row and chat card navigation to drawer state.
4. Add review, document summary, and activity timeline panels.
