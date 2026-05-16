---
description: Run lint + format check on both backend and frontend, report failures concisely.
---

Run code quality checks across the FMS workspaces.

For **both** `backend/` and `frontend/`:
1. `npm run lint`
2. `npm run format:check`

You can run all four commands in parallel (Bash calls in a single message — they're independent).

After all four finish:
- If everything passes, say so in one line.
- If anything fails, list which workspace + check failed and quote the most relevant 5–15 lines of output. Do not paste the full error log.
- Do NOT auto-fix unless the user asks. They may want to see what's wrong first.
