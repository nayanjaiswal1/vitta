# Mobile UI Plan

## Primary Experience

Mobile uses native full-screen detail for transaction inspection and editing. The detail screen is the canonical target from:

- transaction list
- dashboard shortcuts
- chat transaction cards

## Required Surfaces

### Transaction list

- segmented scope/type filters
- search
- `pending_review` badge
- attachment and participant indicators

### Transaction detail

- compact hero summary
- key fields section
- collaborative section
- attachment/document summary
- activity timeline
- review actions

### Chat transaction flow

- full-screen conversation screen
- user bubbles right, assistant left
- document upload entry
- follow-up question chips
- emitted transaction card row
- card press opens detail screen

## Mobile-native Decisions

- detail is full-screen, not a bottom sheet
- lightweight actions may use action sheet or modal
- chat input remains anchored above keyboard
- review confirmation should be one-tap where safe

## Delivery Order

1. Normalize mobile transaction type usage against shared contract.
2. Upgrade detail screen to the canonical model.
3. Add chat screen and navigation entry.
4. Add transaction-card deep linking and review actions.
