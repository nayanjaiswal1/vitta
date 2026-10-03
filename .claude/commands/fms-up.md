---
description: Start the local FMS stack — docker services, then backend and frontend dev servers in the background.
---

Bring the local FMS development stack up.

Run these in order:
1. `docker-compose up -d` — start postgres, redis, and other services from `docker-compose.yml`.
2. Wait for postgres to be healthy: `docker-compose ps` until the postgres service shows `(healthy)`.
3. Load prod data and run all migrations: `bash scripts/sync-prod-db.sh --db-only` (dumps prod, falls back to the last saved dump, loads it locally, then `npm run migration:run`).
4. Start the backend dev server in the background: `cd backend && npm run start:dev` via Bash with `run_in_background: true`.
5. Start the frontend dev server in the background: `cd frontend && npm run dev` via Bash with `run_in_background: true`.
6. Report the bash IDs and any URLs printed (typically `http://localhost:3000` for backend, `http://localhost:5173` for frontend — but use whatever the dev servers actually log).

If any step fails, stop and surface the error — don't continue.
