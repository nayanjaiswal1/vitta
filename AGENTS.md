# Repository Guidelines

## Project Structure & Module Organization
- `backend/`: NestJS API (TypeScript). Main code lives in `backend/src`, organized by feature modules under `backend/src/modules` (for example `auth`, `transactions`, `reports`).
- `frontend/`: React + Vite app (TypeScript). UI is organized by domain in `frontend/src/features`, with shared UI in `frontend/src/components`.
- `shared/`: cross-app TypeScript types used by both frontend and backend.
- Infra and ops files are at the root: `docker-compose.yml`, `docker-compose.prod.yml`, `nginx/`, and `scripts/`.

## Build, Test, and Development Commands
- Start full local stack (DB/Redis/etc.): `docker-compose up -d`
- Backend dev server: `cd backend && npm ci && npm run start:dev`
- Frontend dev server: `cd frontend && npm ci && npm run dev`
- Backend build: `cd backend && npm run build`
- Frontend build: `cd frontend && npm run build`
- Backend migrations/seeding: `cd backend && npm run migration:run && npm run seed`
- Lint and format:
  - `cd backend && npm run lint && npm run format:check`
  - `cd frontend && npm run lint && npm run format:check`

## Coding Style & Naming Conventions
- Prettier is enforced (`.prettierrc`): 2 spaces, single quotes, semicolons, trailing commas, 100-char line width.
- Use `PascalCase` for React components and NestJS classes, `camelCase` for functions/variables, and `kebab-case` for non-class file names where applicable.
- React hooks should use the `useXxx` pattern (for example `useWebSocket.ts`).
- Keep feature logic inside its module/feature folder; avoid cross-feature imports when a shared utility/type can be placed in `shared/`.

## Testing Guidelines
- Backend uses Jest (`cd backend && npm test`), with spec pattern `*.spec.ts`.
- Backend coverage and e2e: `npm run test:cov`, `npm run test:e2e`.
- Frontend uses Vitest (`cd frontend && npm run test`, `npm run test:cov`).
- Add tests near changed logic (service, hook, or component) and include regression tests for bug fixes.

## Commit & Pull Request Guidelines
- Follow Conventional Commits as used in history: `feat:`, `fix:`, `refactor:`, `chore:` (optional scope like `refactor(frontend): ...`).
- Keep commits focused and descriptive; avoid mixing unrelated frontend/backend refactors.
- PRs should include:
  - What changed and why
  - Impacted modules/routes
  - UI screenshots for frontend changes
  - Migration or env var notes (if any)
  - Evidence that lint/tests/build pass

## Security & Configuration Tips
- Never commit secrets. Use local `.env` files and start from `.env.production.example`.
- For schema changes, ship migrations and verify they run before opening a release PR.
