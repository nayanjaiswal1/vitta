# AI Sync & Edit — context (compact)

Quick brief for anyone (or any AI session) picking this up. Branch `fix/review-status-icons`, PR #56 (default branch `main`).

## What it does

`/transactions/ai-sync` has two tabs (`?mode=files|edit`):

- **From files** — upload statements/invoices/JSON/Excel/CSV (or paste) → Combine → **Compare** (read-only preview) → review table → **Apply** (writes, revertible from change history).
- **Edit transactions** — AI bulk edit of existing rows.

Steps: Prepare → Review (`?step=review`) → Apply. Review is a real history entry (Back/Forward work); after a reload it falls back to Prepare because the file is gone.

## Files

| Area                                              | Path                                                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Prompt, JSON template, parse                      | `backend/src/modules/statement-sync/statement-format.ts`                                         |
| Fill gaps (category guess, people, lent/borrowed) | `…/statement-enrich.ts` (+ spec)                                                                 |
| "Parent > Child" category paths                   | `…/category-tree.ts`                                                                             |
| Preview/apply, transfers, people ledgers          | `…/statement-sync.service.ts`, `dto/apply-statement-sync.dto.ts`                                 |
| Page + workspace + stepper                        | `frontend/src/features/statement-sync/pages/AiSyncPage.tsx`, `components/AiSyncWorkspace.tsx`    |
| Upload panel (dropzone, paste, prompt/templates)  | `components/UploadFilesPanel.tsx`                                                                |
| Review screen, per-account card, table            | `components/StatementReview.tsx`, `StatementReviewCard.tsx`, `components/review/ReviewTable.tsx` |
| Review model / apply payload                      | `features/statement-sync/review-model.ts`                                                        |
| Table web component                               | `frontend/src/vendor/notion-table/` (`fixed` attr = inline edit only)                            |

## Rules the data follows

- Amounts are signed in the table (`-` out, `+` in); dates show as `03 Nov 2025`.
- Lent / borrowed / repaid money is **not** income or spending; it goes to a one-to-one person ledger.
- A transfer to an account not yet in the app pairs with the account created from the same file (`new:<index>` keys).
- Categories are paths (`Food & Dining > Restaurants`); missing ones are created on apply.
- The AI prompt must not hard-code a platform (e.g. CRED): classify each line by what it paid.
- Broker payments (Indian Clearing, Zerodha, Groww…) → `Investments`.

## Conventions here

- Tab state lives in the URL via `hooks/useUrlTab` (adds a history entry per switch).
- Dropdown menus: shared `components/ui/dropdown-menu.tsx` (gap, hover/keyboard highlight).
- No native `alert/prompt` — use `ui/dialog`.
- Checks before pushing (frontend): `npx tsc --noEmit -p .`, `npx eslint src/features/statement-sync`, `npx vitest run`. Backend: `npx jest src/modules/statement-sync`.

## Open items

- **CI cannot run** (GitHub billing: "recent account payments have failed"). PR #56 must not merge until it passes; PR #55 was merged earlier before CI could run.
- ~297 of 839 lines in `finance_import_v2.json` still have no category (mostly transfers, card bills, UPI handles).
- Review table → Forward/Back reloads the comparison (edits are not kept).
- One more native `prompt()` remains in `features/transactions/components/DocumentHistoryModal.tsx`.
- Do not commit the locally deleted `AGENTS.md` / `CLAUDE.md`.
- Local dev: Postgres `fms-postgres`, Redis `fms-redis`, backend `:3000`, Vite `:5173` — stop when done.
