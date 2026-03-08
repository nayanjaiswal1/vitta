# Architecture

**Analysis Date:** 2026-03-08

## Pattern Overview

**Overall:** Modular Monolith with Feature-Based Architecture

The application follows a **modular monolith** architecture using **NestJS** for the backend and **React + Vite** for the frontend. The codebase is organized around feature modules that encapsulate related functionality, making the system scalable and maintainable.

**Key Characteristics:**

- Feature modules are self-contained units with controllers, services, and entities
- Shared types in `shared/` provide single source of truth for domain models
- RESTful API with Swagger documentation at `/api/docs`
- JWT-based authentication with role-based access control (RBAC)
- Feature flag system for progressive rollouts and tier-based access

## Layers

### Backend Layers

**1. Controller Layer (`backend/src/modules/*/[module].controller.ts`):**

- Purpose: Handle HTTP requests and responses
- Location: `backend/src/modules/`
- Contains: REST endpoints decorated with `@Controller()`, `@Get()`, `@Post()`, etc.
- Depends on: Service layer
- Used by: Frontend API clients, external services

**2. Service Layer (`backend/src/modules/*/[module].service.ts`):**

- Purpose: Business logic and data transformation
- Location: `backend/src/modules/`
- Contains: Core business operations, database queries via TypeORM
- Depends on: Entity layer, other services
- Used by: Controllers, other services

**3. Entity Layer (`backend/src/database/entities/*.entity.ts`):**

- Purpose: Database schema definitions using TypeORM
- Location: `backend/src/database/entities/`
- Contains: TypeORM entity classes with decorators for table mappings
- Depends on: None (base layer)
- Used by: Services, controllers via TypeORM

**4. Common/Shared Layer (`backend/src/common/`):**

- Purpose: Cross-cutting concerns used across modules
- Location: `backend/src/common/`
- Contains: Guards (`guards/`), Decorators (`decorators/`), Pipes (`pipes/`), Interceptors (`interceptors/`), Filters (`filters/`), Storage (`storage/`), Utilities (`utils/`)
- Depends on: Configuration
- Used by: All modules

**5. Configuration Layer (`backend/src/config/`):**

- Purpose: Application configuration management
- Location: `backend/src/config/`
- Contains: Config files for database, JWT, Redis, uploads, storage
- Depends on: Environment variables
- Used by: All modules via NestJS ConfigModule

### Frontend Layers

**1. Page/View Layer (`frontend/src/features/[feature]/pages/*.tsx`):**

- Purpose: Route-level components handling page rendering
- Location: `frontend/src/features/*/pages/`
- Contains: Full-page React components
- Depends on: Components, hooks, stores
- Used by: React Router via `routes.config.tsx`

**2. Component Layer (`frontend/src/features/*/components/*`, `frontend/src/components/`):**

- Purpose: Reusable UI components
- Location: `frontend/src/features/*/components/`, `frontend/src/components/`
- Contains: Functional React components
- Depends on: Design system tokens, hooks
- Used by: Pages, other components

**3. Hook Layer (`frontend/src/hooks/*.ts`):**

- Purpose: State management and side effects
- Location: `frontend/src/hooks/`
- Contains: Custom React hooks
- Depends on: API services, stores
- Used by: Components, pages

**4. Store Layer (`frontend/src/stores/*.ts`):**

- Purpose: Global state management using Zustand
- Location: `frontend/src/stores/`
- Contains: State stores for auth, subscriptions, preferences
- Depends on: API services
- Used by: Hooks, components, pages

**5. API Layer (`frontend/src/services/*.ts`):**

- Purpose: HTTP client abstraction for backend communication
- Location: `frontend/src/services/`
- Contains: Axios-based API clients
- Depends on: React Query (TanStack Query)
- Used by: Hooks, stores

**6. Design System Layer (`frontend/src/design-system/`):**

- Purpose: Theming and design tokens
- Location: `frontend/src/design-system/`
- Contains: Theme definitions, color/spacing/typography tokens
- Depends on: CSS variables
- Used by: Components

## Data Flow

### API Request Flow (User Creates Transaction):

1. **Frontend**: User fills form → calls hook (e.g., `useTransactions`) → calls API service (`transactions.api.ts`)
2. **HTTP**: Axios sends POST to `/api/transactions`
3. **Controller**: `TransactionsController.create()` receives request with `@CurrentUser()` decorator extracting user ID
4. **Guard**: `JwtAuthGuard` validates JWT token, `RolesGuard` checks permissions
5. **Pipe**: `ValidationPipe` validates DTO (`CreateTransactionDto`)
6. **Service**: `TransactionsService.create()` processes business logic
7. **Entity**: TypeORM creates `Transaction` record in PostgreSQL
8. **Response**: Data flows back through interceptor (`TransformInterceptor`) → controller → frontend
9. **Frontend**: React Query invalidates cache → UI updates via subscription

### Frontend State Flow:

1. **Page Load**: `App.tsx` checks auth via `useAuthInit()` hook
2. **Auth State**: Stored in Zustand (`authStore.ts`)
3. **Data Fetching**: React Query caches server state
4. **Subscriptions**: WebSocket or polling updates store
5. **UI Update**: React re-renders affected components

## Key Abstractions

### Backend

**Feature Module:**

- Purpose: Encapsulates a domain area (e.g., Transactions, Accounts)
- Examples: `backend/src/modules/transactions/`, `backend/src/modules/budgets/`
- Pattern: Controller + Service + Module (standard NestJS)

**DTO (Data Transfer Object):**

- Purpose: Input validation and type safety for API requests
- Location: `backend/src/modules/[module]/dto/*.dto.ts`
- Pattern: Class with class-validator decorators

**Entity:**

- Purpose: Database table mapping
- Location: `backend/src/database/entities/*.entity.ts`
- Pattern: TypeORM @Entity() decorated classes

### Frontend

**Feature Module:**

- Purpose: Self-contained feature with pages, components, hooks, and config
- Location: `frontend/src/features/[feature-name]/`
- Pattern: `pages/`, `components/`, `hooks/`, `config/`, `utils/`

**Custom Hook:**

- Purpose: Encapsulate logic and stateful behavior
- Location: `frontend/src/hooks/use*.ts`
- Pattern: `useXxx` naming, return tuple or object

**Zustand Store:**

- Purpose: Global client state
- Location: `frontend/src/stores/*.ts`
- Pattern: Create store function with initial state

## Entry Points

### Backend

**Main Entry:**

- Location: `backend/src/main.ts`
- Triggers: `npm run start:dev` or Docker container startup
- Responsibilities: Create NestJS app, configure middleware, setup Swagger, start HTTP server

**App Module:**

- Location: `backend/src/app.module.ts`
- Triggers: Imported by main.ts during bootstrap
- Responsibilities: Register all feature modules, configure database, Redis, Bull queues, rate limiting, global guards

### Frontend

**Main Entry:**

- Location: `frontend/src/main.tsx`
- Triggers: Browser loads the application
- Responsibilities: Render React app with providers (QueryClient, BrowserRouter, ThemeProvider, HelmetProvider)

**App Component:**

- Location: `frontend/src/App.tsx`
- Triggers: Rendered by main.tsx
- Responsibilities: Route configuration, auth state handling, protected/public route separation

## Error Handling

**Backend Strategy:**

- Global exception filter (`AllExceptionsFilter`) catches all unhandled exceptions
- Transform interceptor wraps responses in standardized format
- Validation pipe enforces DTO validation with class-validator
- Custom exceptions throw appropriate HTTP status codes

**Frontend Strategy:**

- ErrorBoundary components at app/page level
- React Query error handling in hooks
- Toast notifications for user feedback
- Error reporting service for tracking

## Cross-Cutting Concerns

**Logging:** Winston logger via `logger.module.ts` with configurable transports

**Validation:** class-validator with global ValidationPipe

**Authentication:** JWT via @nestjs/jwt with httpOnly cookies, optional local storage fallback

**Authorization:** Role-based guards (RolesGuard), ownership guards (OwnershipGuard), feature access guards

**Caching:** Redis via @nestjs/cache-manager, in-memory cache fallback

**Rate Limiting:** @nestjs/throttler with configurable TTL and limits

**Async Processing:** Bull queues for background jobs (statement processing, notifications)

**Scheduling:** @nestjs/schedule for cron jobs

---

_Architecture analysis: 2026-03-08_
