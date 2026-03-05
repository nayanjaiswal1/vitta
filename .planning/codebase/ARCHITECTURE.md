# Architecture

**Analysis Date:** 2026-03-05

## Pattern Overview

**Overall:** Modular Monolith with Feature-Based Organization

This is a full-stack Finance Management System using a modular monolith architecture. The backend uses NestJS with a feature-module organization pattern, while the frontend uses React with a feature-based directory structure. Both tiers share TypeScript types through a `shared` package.

**Key Characteristics:**
- **Backend:** NestJS modular architecture with TypeORM for database operations
- **Frontend:** React SPA with Vite, using TanStack Query for data fetching and React Router for navigation
- **Shared:** Cross-app TypeScript types in `shared/` directory
- **Mobile:** React Native/Expo app for mobile access

## Layers

### Backend Layers

**1. Entry Layer:**
- Location: `backend/src/main.ts`
- Responsibilities: Application bootstrap, global middleware setup, Swagger documentation
- Triggers: `npm run start:dev` or `npm run start`

**2. Module Layer:**
- Location: `backend/src/modules/*`
- Responsibilities: Feature-specific business logic, API endpoints, service orchestration
- Contains: Controllers, Services, DTOs, Entities
- Key modules: `auth`, `transactions`, `accounts`, `budgets`, `groups`, `ai`, `notifications`

**3. Database Layer:**
- Location: `backend/src/database/entities/*`
- Responsibilities: TypeORM entities, migrations, database schema definition
- Entities: User, Account, Transaction, Budget, Group, etc.

**4. Common Layer:**
- Location: `backend/src/common/*`
- Responsibilities: Cross-cutting concerns - guards, decorators, interceptors, services
- Contains: JWT auth guard, roles guard, ownership guard, caching, logging

**5. Configuration Layer:**
- Location: `backend/src/config/*`
- Responsibilities: Application configuration (database, JWT, Redis, uploads)
- Uses: NestJS ConfigModule with registerAs pattern

### Frontend Layers

**1. Entry Layer:**
- Location: `frontend/src/App.tsx`
- Responsibilities: Route configuration, auth initialization, error boundaries
- Uses: React Router v6 with lazy loading

**2. Feature Layer:**
- Location: `frontend/src/features/*`
- Responsibilities: Domain-specific pages and components
- Contains: Pages, components, config specific to each domain

**3. Component Layer:**
- Location: `frontend/src/components/*`
- Responsibilities: Reusable UI components
- Subdirs: `ui/`, `layout/`, `form/`, `virtual/`, `ai-chatbot/`

**4. Hook Layer:**
- Location: `frontend/src/hooks/*`
- Responsibilities: Reusable stateful logic
- Custom hooks: `useAuthInit`, `useCrud`, `useWebSocket`, `useFilters`

**5. State Layer:**
- Location: `frontend/src/stores/*`
- Responsibilities: Global client state
- Uses: Zustand for state management

**6. Lib Layer:**
- Location: `frontend/src/lib/*`
- Responsibilities: API client, utilities, query keys
- Contains: Axios instance, API utilities

## Data Flow

### API Request Flow (Backend)

```
HTTP Request → Main.ts (Bootstrap)
           → Global Prefix (/api)
           → JWT Auth Guard (validates token)
           → Role Guard (checks permissions)
           → Controller (@Controller)
           → Service (business logic)
           → TypeORM Entity (database)
           → Response Interceptor (transform response)
           → Client
```

### Frontend Data Flow

```
User Action → React Component
          → Hook (useXxx)
          → TanStack Query (useQuery/useMutation)
          → API Client (axios instance)
          → Backend API
          → Response → Query Cache Update → UI Re-render
```

### Authentication Flow

1. User submits credentials via `LoginPage`
2. POST to `/api/auth/login`
3. Backend validates, returns JWT tokens in httpOnly cookies
4. Frontend stores JWT in localStorage for API calls
5. `useAuthInit` hook checks for existing session on app mount
6. Auth store (`authStore.ts`) maintains global auth state

### Real-time Updates (WebSocket)

```
Backend Event → WebSocket Gateway (notifications.gateway.ts)
            → Frontend WebSocket Hook (useWebSocket.ts)
            → Subscription Store Update → UI Update
```

## Key Abstractions

**Backend:**

| Abstraction | Purpose | Examples |
|-------------|---------|----------|
| Module | Feature boundary and DI container | `TransactionsModule`, `AuthModule` |
| Service | Business logic | `TransactionsService`, `AccountsService` |
| Controller | HTTP endpoints | `TransactionsController`, `GroupsController` |
| Entity | Database model | `Transaction`, `Account`, `User` |
| Guard | Permission checks | `JwtAuthGuard`, `RolesGuard`, `OwnershipGuard` |
| Decorator | Metadata injection | `@CurrentUser()`, `@Ownership()` |
| Interceptor | Request/response transformation | `TransformInterceptor`, `CacheInterceptor` |
| Pipe | Data validation | `ValidationPipe` |

**Frontend:**

| Abstraction | Purpose | Examples |
|-------------|---------|----------|
| Feature | Domain organization | `transactions`, `budgets`, `groups` |
| Page | Route component | `TransactionsPage`, `DashboardPage` |
| Component | UI building block | `TransactionModal`, `ElegantTable` |
| Hook | Stateful logic | `useCrud`, `useWebSocket`, `useFilters` |
| Store | Global state | `authStore`, `subscriptionStore` |
| Config | Static configuration | `routes.config`, `api.config` |

## Entry Points

**Backend:**
- `backend/src/main.ts` - Application entry, middleware, Swagger setup
- `backend/src/app.module.ts` - Root module, imports all feature modules
- `backend/src/config/*` - Configuration loaders

**Frontend:**
- `frontend/src/main.tsx` - React DOM render
- `frontend/src/App.tsx` - Router setup, auth initialization
- `frontend/src/config/routes.config.tsx` - Route definitions

**Shared:**
- `shared/types/index.ts` - Shared TypeScript types
- `shared/types/entities.ts` - Entity type definitions

## Error Handling

**Backend:**
- Global exception filter: `backend/src/common/filters/http-exception.filter.ts`
- Custom exceptions thrown in services
- HTTP status codes with standardized error responses

**Frontend:**
- Error boundary: `frontend/src/components/error-boundary/ErrorBoundary.tsx`
- Axios interceptor handles 401 responses (redirect to login)
- TanStack Query handles server errors

## Cross-Cutting Concerns

**Authentication:** JWT via httpOnly cookies (backend) + localStorage (frontend API)
**Authorization:** Role-based + ownership-based guards
**Logging:** Winston logger with NestJS integration
**Validation:** DTOs with class-validator
**Caching:** Redis with NestJS CacheModule
**Rate Limiting:** NestJS ThrottlerModule
**API Documentation:** Swagger/OpenAPI via @nestjs/swagger
**Task Queue:** BullMQ for background jobs
**Real-time:** WebSocket Gateway for notifications

---

*Architecture analysis: 2026-03-05*
