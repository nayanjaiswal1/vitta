---
description: Auto-fix lint + formatting issues across backend and frontend.
---

Auto-fix style issues across the FMS workspaces.

In parallel:
1. `cd backend && npm run lint -- --fix` (or `npm run lint:fix` if that script exists — check `package.json`)
2. `cd backend && npx prettier --write "src/**/*.{ts,tsx,js,json}"`
3. `cd frontend && npm run lint -- --fix`
4. `cd frontend && npx prettier --write "src/**/*.{ts,tsx,js,json,css,scss}"`

After:
- Run `git status` so the user sees what changed.
- Do NOT commit. Let the user review the diff first.
