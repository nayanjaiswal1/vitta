# Vitta

- No new .md files or tests unless asked; update existing docs.
- `backend/` NestJS, `frontend/` React+Vite, `shared/` types. Feature detail: `docs/architecture.md`.
- Run via `/fms-up|down|lint|test|fix`; schema changes → `fms-migration` skill.
- Page tabs: `useUrlTab(TABS)`, never `useState`; use shared `Tabs`.
- Transfer = one row (`transferToAccountId`); refund = negative expense; money with a person = `settlement` (sign = direction) in their 1-1 group; balance math only in `balance-effects.ts`.
- Bank text is `metadata.statementText` (use `statementMeta()`); batch writes → change-history.

## Homelab context (Vitta)
- Check first: `git status`, `gh run list -L 3` (CI was failing on 2026-12-13), `docs/architecture.md`.
- Run/test: `/fms-up`, `/fms-test`, `/fms-lint`. Deploy: manual, `./scripts/deploy.sh` (no Jenkins; merging to `main` deploys nothing; helm chart `deploy/helm/fms`), migrations run as backend init containers.
- MCP: `backend/src/modules/mcp`, bearer API tokens; server name `vitta`.
- Homelab apps: SadhakLab (learning), Vitta (finance), Smriti (notes/second brain, vault repo `ai-memory`), Setu (clipboard sync, repo `clipsync`), Karya (to-dos, a checklist in the Smriti vault). Each MCP connector holds only its own data; never mix them.
- Hosts: k3s on the ideapad (apps live here). Oracle free server `ssh oracle` (1 GB RAM): CI runner + scheduled jobs only, no apps. Scripts in `ideapad-config/oracle/`.
- Never delete data, rename domains/DNS, drop databases or change secrets without asking first.
