# Codebase Structure

**Analysis Date:** 2026-03-05

## Directory Layout

```
ai-based-fms/
├── backend/                 # NestJS API (TypeScript)
│   └── src/
│       ├── main.ts         # Entry point
│       ├── app.module.ts   # Root module
│       ├── config/         # Configuration files
│       ├── common/         # Guards, decorators, interceptors, services
│       ├── database/       # Entities, migrations, seeds
│       ├── modules/        # Feature modules
│       └── scripts/        # Database scripts
├── frontend/               # React + Vite (TypeScript)
│   └── src/
│       ├── App.tsx         # Root component, router
│       ├── components/     # Shared UI components
│       ├── features/       # Feature-based pages/components
│       ├── hooks/          # Custom React hooks
│       ├── stores/         # Zustand stores
│       ├── lib/            # Utilities, API client
│       ├── config/         # Routes, API config
│       ├── contexts/       # React contexts
│       ├── types/          # Frontend-specific types
│       ├── utils/          # Helper functions
│       └── design-system/  # Component library
├── shared/                 # Cross-app TypeScript types
│   └── types/
├── mobile/                 # React Native/Expo app
│   └── src/
├── scripts/                # Deployment/maintenance scripts
├── nginx/                  # Nginx configuration
└── docker-compose*.yml     # Docker orchestration
```

## Directory Purposes

### Backend Directories

**`backend/src/modules/`:**
- Purpose: Feature-based business logic
- Contains: Controllers, Services, DTOs, Entities for each feature
- Key modules: `auth`, `transactions`, `accounts`, `budgets`, `groups`, `ai`, `notifications`, `admin`

**`backend/src/common/`:**
- Purpose: Cross-cutting concerns
- Contains: `guards/`, `decorators/`, `interceptors/`, `pipes/`, `filters/`, `services/`, `modules/`

**`backend/src/database/`:**
- Purpose: Data layer
- Contains: `entities/`, `migrations/`, `seeds/`

**`backend/src/config/`:**
- Purpose: Application configuration
- Contains: `app.config.ts`, `database.config.ts`, `jwt.config.ts`, `redis.config.ts`

### Frontend Directories

**`frontend/src/features/`:**
- Purpose: Domain-specific code
- Contains: Pages, components, config organized by feature
- Key features: `auth`, `transactions`, `accounts`, `budgets`, `groups`, `dashboard`, `ai`, `settings`

**`frontend/src/components/`:**
- Purpose: Reusable UI components
- Subdirs: `ui/`, `layout/`, `form/`, `virtual/`, `shared/`, `ai-chatbot/`

**`frontend/src/hooks/`:**
- Purpose: Custom React hooks for reusable logic
- Examples: `useAuthInit.ts`, `useCrud.ts`, `useWebSocket.ts`, `useFilters.ts`

**`frontend/src/stores/`:**
- Purpose: Global state management (Zustand)
- Files: `authStore.ts`, `subscriptionStore.ts`, `preferencesStore.ts`

**`frontend/src/lib/`:**
- Purpose: Core utilities
- Files: `api.ts` (axios instance), `queryKeys.ts`, `utils.ts`, `form/`

**`frontend/src/config/`:**
- Purpose: Application configuration
- Files: `routes.config.tsx`, `api.config.ts`, `queryClient.ts`

**`frontend/src/design-system/`:**
- Purpose: Internal component library
- Contains: `tokens/`, `components/`, `utils/`

## Key File Locations

### Entry Points

- `backend/src/main.ts` - NestJS bootstrap
- `backend/src/app.module.ts` - Root module
- `frontend/src/App.tsx` - React router setup
- `frontend/src/main.tsx` - React DOM render
- `shared/types/index.ts` - Shared types export

### Configuration Files

- `backend/src/config/*.ts` - All backend config modules
- `frontend/src/config/routes.config.tsx` - Route definitions
- `frontend/src/config/api.config.ts` - API configuration
- `.prettierrc` - Code formatting rules

### Core Logic

- `backend/src/modules/*/services/*.service.ts` - Business logic
- `backend/src/modules/*/*.controller.ts` - API controllers
- `frontend/src/features/*/pages/*.tsx` - Page components
- `frontend/src/hooks/use*.ts` - Custom hooks

### Testing

- `backend/src/**/*.spec.ts` - Jest unit tests
- `frontend/src/**/*.test.*` - Vitest tests

## Naming Conventions

### Backend Files

| Pattern | Example |
|---------|---------|
| Modules | `transactions.module.ts` |
| Controllers | `transactions.controller.ts` |
| Services | `transactions.service.ts` |
| Entities | `transaction.entity.ts` |
| DTOs | `create-transaction.dto.ts` |
| Guards | `jwt-auth.guard.ts` |
| Decorators | `current-user.decorator.ts` |
| Interceptors | `transform.interceptor.ts` |
| Pipes | `validation.pipe.ts` |

### Frontend Files

| Pattern | Example |
|---------|---------|
| Pages | `TransactionsPage.tsx` |
| Components | `TransactionModal.tsx` |
| Hooks | `useWebSocket.ts` |
| Stores | `authStore.ts` |
| Config | `routes.config.tsx` |
| Types | `api.types.ts` |

### Directories

- **Backend modules:** `kebab-case` (e.g., `transactions`, `auth`)
- **Frontend features:** `kebab-case` (e.g., `transactions`, `dashboard`)
- **Common/shared:** `kebab-case` (e.g., `common`, `types`)

## Where to Add New Code

### New Backend Feature

1. Create module directory: `backend/src/modules/[feature-name]/`
2. Create files:
   - `[feature-name].module.ts`
   - `[feature-name].service.ts`
   - `[feature-name].controller.ts`
3. Add DTOs in `dto/` subdirectory
4. Add entities in `database/entities/`
5. Register module in `app.module.ts`

### New Frontend Feature

1. Create feature directory: `frontend/src/features/[feature-name]/`
2. Create pages in `pages/`
3. Create components in `components/`
4. Add config in `config/` if needed
5. Add route in `frontend/src/config/routes.config.tsx`
6. Add query keys in `frontend/src/lib/queryKeys.ts`

### New Component

1. **Reusable UI:** `frontend/src/components/ui/` or `frontend/src/components/[category]/`
2. **Feature-specific:** `frontend/src/features/[feature]/components/`
3. **Design system:** `frontend/src/design-system/components/`

### New Hook

1. **Data fetching:** `frontend/src/hooks/use[Entity].ts`
2. **State/logic:** `frontend/src/hooks/use[Behavior].ts`
3. **Utility:** `frontend/src/utils/[name].ts`

### New Store

1. Location: `frontend/src/stores/[name]Store.ts`
2. Use Zustand for state management

### New API Endpoint

1. Add controller method in `backend/src/modules/[module]/[module].controller.ts`
2. Add service method in `backend/src/modules/[module]/[module].service.ts`
3. Add DTO in `backend/src/modules/[module]/dto/`
4. Update Swagger decorators

### New Database Entity

1. Create entity in `backend/src/database/entities/[entity-name].entity.ts`
2. Export from `backend/src/database/entities/index.ts`
3. Create migration in `backend/src/database/migrations/`
4. Add seed data if needed in `backend/src/database/seeds/`

## Special Directories

**`backend/src/scripts/`:**
- Purpose: One-off database scripts
- Generated: No
- Committed: Yes
- Examples: `seed-demo-user.ts`, `make-super-admin.ts`

**`backend/src/database/migrations/`:**
- Purpose: Schema migrations
- Generated: Yes (via TypeORM CLI)
- Committed: Yes

**`backend/src/database/seeds/`:**
- Purpose: Initial data population
- Generated: No
- Committed: Yes

**`frontend/src/design-system/tokens/`:**
- Purpose: Design system tokens (colors, spacing, typography)
- Generated: No
- Committed: Yes

**`mobile/src/`:**
- Purpose: React Native/Expo mobile app
- Generated: No
- Committed: Yes

---

*Structure analysis: 2026-03-05*
