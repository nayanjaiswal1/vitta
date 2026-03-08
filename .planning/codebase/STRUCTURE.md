# Codebase Structure

**Analysis Date:** 2026-03-08

## Directory Layout

```
ai-based-fms/
├── backend/                 # NestJS API (TypeScript)
├── frontend/                # React + Vite app (TypeScript)
├── shared/                  # Cross-app TypeScript types
├── packages/                # Monorepo packages (flagforge-backend)
├── docs/                    # Project documentation
├── scripts/                 # Utility scripts
├── nginx/                   # Nginx configuration
├── docker-compose.yml       # Local development stack
├── docker-compose.prod.yml  # Production stack
├── AGENTS.md               # Repository guidelines
└── CLAUDE.md              # AI assistant configuration
```

## Directory Purposes

### Backend (`backend/`)

**Core Application:**

- `backend/src/main.ts` - Application entry point
- `backend/src/app.module.ts` - Root module registering all feature modules
- `backend/src/config/` - Configuration files (database, JWT, Redis, storage, upload)
- `backend/src/types/` - TypeScript type declarations

**Database:**

- `backend/src/database/entities/` - TypeORM entity definitions (~50+ entities)
- `backend/src/database/migrations/` - Database migrations
- `backend/src/database/seeds/` - Seed data for development

**Feature Modules (`backend/src/modules/`):**

- `auth/` - Authentication (login, register, JWT)
- `accounts/` - Financial accounts management
- `transactions/` - Transaction CRUD, import, parsing
- `categories/` - Transaction categories
- `tags/` - Transaction tags
- `budgets/` - Budget management
- `groups/` - Group expenses and collaboration
- `shared-expenses/` - Shared expense tracking
- `investments/` - Investment portfolio
- `lend-borrow/` - Lending/borrowing tracking
- `households/` - Multi-user households
- `dashboard/` - Dashboard data aggregation
- `analytics/` - Financial analytics
- `insights/` - AI-powered financial insights
- `ai/` - AI services (categorization, parsing)
- `import/` - Bank statement import, parsing
- `email/` - Email integration (Gmail OAuth)
- `chat/` - Real-time chat for groups
- `document-processing/` - OCR and document parsing
- `notifications/` - Push and email notifications
- `subscriptions/` - SaaS subscription management
- `admin/` - Admin dashboard and management
- `health/` - Health check endpoints
- `job-monitor/` - Background job monitoring

**Common Shared (`backend/src/common/`):**

- `common/guards/` - Auth guards (JwtAuthGuard, RolesGuard, OwnershipGuard)
- `common/decorators/` - Custom decorators (@CurrentUser, @Ownership, @Roles)
- `common/pipes/` - Validation pipe
- `common/filters/` - Exception filters
- `common/interceptors/` - Response transformers, caching
- `common/storage/` - File storage abstraction (local/S3)
- `common/utils/` - Utility functions
- `common/services/` - Shared services (Redis, metrics, cache)
- `common/modules/` - Feature access and dynamic features

**Scripts:**

- `backend/src/scripts/` - One-time scripts (create-admin, seed-_, grant-_)

### Frontend (`frontend/`)

**Entry Points:**

- `frontend/src/main.tsx` - React application bootstrap
- `frontend/src/App.tsx` - Root component with routing

**Core:**

- `frontend/src/config/` - App configuration (routes, query client, API)
- `frontend/src/stores/` - Zustand state stores (auth, subscription, preferences)
- `frontend/src/hooks/` - Custom React hooks (~30+ hooks)
- `frontend/src/services/` - API client services

**Design System:**

- `frontend/src/design-system/` - Theme tokens, colors, typography, spacing
- `frontend/src/contexts/` - React contexts (Theme, PageTitle)
- `frontend/src/styles/` - Global CSS

**Features (`frontend/src/features/`):**

- `auth/` - Login, register, password reset, demo
- `dashboard/` - Main dashboard with widgets
- `transactions/` - Transaction list, detail, filters, forms
- `accounts/` - Account management
- `budgets/` - Budget creation and tracking
- `groups/` - Group management
- `shared-expenses/` - Shared expense tracking
- `investments/` - Investment portfolio
- `lend-borrow/` - Lending/borrowing
- `households/` - Household management
- `analytics/` - Analytics dashboard
- `insights/` - AI insights
- `import/` - Statement import
- `email/` - Email integration UI
- `reports/` - Report generation
- `settings/` - User settings, categories, tags
- `admin/` - Admin panel
- `audit/` - Activity logs
- `reconciliation/` - Account reconciliation
- `balance-tracker/` - Balance tracking
- `ai/` - AI features UI

**Shared Components:**

- `frontend/src/components/` - Reusable UI components (layout, error-boundary, virtual lists)
- `frontend/src/lib/` - Utility libraries (form builder, API helpers, query keys)

**Utilities:**

- `frontend/src/utils/` - Formatting, currency, i18n helpers
- `frontend/src/i18n/` - Internationalization config
- `frontend/src/locales/` - Translation files (en, ja, fr, ar)

### Shared (`shared/`)

- `shared/types/` - Shared TypeScript interfaces
- `shared/types/entities.ts` - Domain entity types used by both frontend and backend

## Key File Locations

### Entry Points

- `backend/src/main.ts`: Backend API entry
- `frontend/src/main.tsx`: Frontend SPA entry
- `frontend/src/App.tsx`: Main React component with routing

### Configuration

- `backend/src/config/*.config.ts`: Backend config modules
- `frontend/src/config/*.config.ts`: Frontend config (routes, query client)
- `frontend/tailwind.config.js`: Tailwind CSS configuration
- `frontend/vite.config.ts`: Vite bundler configuration

### Core Logic

- `backend/src/modules/[module]/[module].service.ts`: Business logic
- `backend/src/modules/[module]/[module].controller.ts`: API endpoints
- `backend/src/database/entities/*.entity.ts`: Database models

### Testing

- `backend/src/**/*.spec.ts`: Jest unit tests
- `frontend/src/**/*.spec.ts` or `*.test.ts`: Vitest tests

## Naming Conventions

### Files

**Backend:**

- Modules/Controllers/Services: `PascalCase` (e.g., `TransactionsController.ts`)
- Entities: `PascalCase` singular (e.g., `Transaction.entity.ts`)
- DTOs: `PascalCase` with suffix (e.g., `CreateTransactionDto.ts`)
- Config: `camelCase` (e.g., `database.config.ts`)
- General: `kebab-case` or `PascalCase`

**Frontend:**

- Pages/Components: `PascalCase` (e.g., `TransactionsPage.tsx`)
- Hooks: `camelCase` with `use` prefix (e.g., `useTransactions.ts`)
- Services: `camelCase` (e.g., `api.ts`)
- Utils: `camelCase` (e.g., `formatting.ts`)
- Config: `camelCase` (e.g., `routes.config.tsx`)

### Directories

- Feature modules: `kebab-case` or `PascalCase` (e.g., `transactions/`, `shared-expenses/`)
- Backend modules: `kebab-case` (e.g., `transactions/`, `households/`)
- Frontend features: `kebab-case` (e.g., `transactions/`, `shared-expenses/`)

### API Endpoints

- RESTful: lowercase plural nouns (e.g., `/api/transactions`, `/api/accounts`)
- Controller names match route: `@Controller('transactions')`

## Where to Add New Code

### Backend

**New Feature Module:**

1. Create `backend/src/modules/[feature-name]/`
2. Add controller: `[feature-name].controller.ts`
3. Add service: `[feature-name].service.ts`
4. Add module: `[feature-name].module.ts`
5. Add DTOs in `dto/` subdirectory
6. Add entities to `database/entities/`
7. Register in `app.module.ts`

**New Entity:**

- Location: `backend/src/database/entities/[EntityName].entity.ts`
- Register in: Module's `TypeOrmModule.forFeature([EntityName])`

**New API Endpoint:**

- Location: Existing or new controller
- Pattern: Add method with decorators (`@Get()`, `@Post()`, etc.)

### Frontend

**New Feature:**

1. Create `frontend/src/features/[feature-name]/`
2. Add pages in `pages/`
3. Add components in `components/`
4. Add hooks in `hooks/` (or use shared)
5. Add config in `config/`
6. Register routes in `frontend/src/config/routes.config.tsx`

**New Page:**

- Location: `frontend/src/features/[feature]/pages/PageName.tsx`
- Route: Add to `routes.config.tsx`

**New Component:**

- Location: `frontend/src/features/[feature]/components/` or `frontend/src/components/`
- Use: Import in page or other component

**New Hook:**

- Location: `frontend/src/hooks/useXxx.ts`
- Pattern: Export function named `useXxx`

**New API Service:**

- Location: `frontend/src/services/api.ts` or create new file
- Pattern: Use existing API patterns with Axios

## Special Directories

**Migrations:**

- Location: `backend/src/database/migrations/`
- Generated: Yes (via TypeORM CLI)
- Committed: Yes (version controlled)

**Seeds:**

- Location: `backend/src/database/seeds/`
- Generated: Manual
- Committed: Yes (development data)

**Uploads:**

- Location: `backend/uploads/`
- Generated: Runtime
- Committed: No (in .gitignore)

**Build Output:**

- Location: `backend/dist/`, `frontend/dist/`
- Generated: Yes (npm run build)
- Committed: No

**Node Modules:**

- Location: `backend/node_modules/`, `frontend/node_modules/`
- Generated: Yes (npm install)
- Committed: No (in .gitignore)

---

_Structure analysis: 2026-03-08_
