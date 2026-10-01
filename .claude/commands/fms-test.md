---
description: Run the test suites for backend and frontend, report pass/fail concisely.
---

Run all FMS tests.

One after the other (not in parallel: each suite spawns its own worker pool and running both at once can exhaust RAM):
1. `cd backend && npm test`
2. `cd frontend && npm run test`

After both finish:
- If everything passes, report totals (e.g. "backend: 84 passed, frontend: 32 passed").
- If anything fails, list which workspace, the failing test names, and the most relevant ~10 lines of failure output. Don't paste full logs.
- Note any flaky-looking failures (timeouts, racing on ports) separately from real assertion failures.
