# Vitta

- No new .md files or tests unless asked; update existing docs.
- `backend/` NestJS, `frontend/` React+Vite, `shared/` types. Feature detail: `docs/architecture.md`.
- Run via `/fms-up|down|lint|test|fix`; schema changes → `fms-migration` skill.
- Page tabs: `useUrlTab(TABS)`, never `useState`; use shared `Tabs`.
- Transfer = one row (`transferToAccountId`); refund = negative expense; money with a person = `settlement` (sign = direction) in their 1-1 group; balance math only in `balance-effects.ts`.
- Bank text is `metadata.statementText` (use `statementMeta()`); batch writes → change-history.
