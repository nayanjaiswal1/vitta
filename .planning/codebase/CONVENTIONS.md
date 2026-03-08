# Coding Conventions

**Analysis Date:** 2026-03-08

## Naming Patterns

**Files (Backend):**

- PascalCase for all TypeScript files: `UsersService.ts`, `TransactionEntity.ts`
- DTOs use `.dto.ts` suffix: `CreateUserDto.ts`, `UpdateTransactionDto.ts`
- Entities use `.entity.ts` suffix: `User.entity.ts`, `Account.entity.ts`
- Spec files use `.spec.ts` suffix: `transactions.service.spec.ts`

**Files (Frontend):**

- PascalCase for components: `TransactionDetailDrawer.tsx`, `ChatMessages.tsx`
- camelCase for hooks: `useTransactions.ts`, `useAuth2FA.ts`
- camelCase for utilities: `transactionIcons.ts`
- kebab-case for non-class files where applicable
- Spec files use `.spec.tsx` suffix: `TransactionDetailDrawer.spec.tsx`

**Functions:**

- camelCase: `findById()`, `searchUsers()`, `createTransaction()`
- Verb-prefixed: `findBy*`, `create*`, `update*`, `delete*`, `get*`
- Service methods descriptive: `searchUsers()`, `recordSettlement()`

**Variables:**

- camelCase: `userId`, `transactionAmount`, `queryClient`
- Private class properties prefixed with `_` (rarely used)

**Types/Interfaces:**

- PascalCase: `User`, `Transaction`, `TransactionType`
- Often prefixed with entity name: `UserDto`, `TransactionCreateInput`

## Code Style

**Formatting:**

- Tool: Prettier (enforced)
- Settings in `.prettierrc`:
  ```json
  {
    "singleQuote": true,
    "trailingComma": "all",
    "semi": true,
    "printWidth": 100,
    "tabWidth": 2,
    "useTabs": false,
    "arrowParens": "always",
    "endOfLine": "lf"
  }
  ```

**Linting:**

**Backend (.eslintrc.js):**

- Parser: `@typescript-eslint/parser`
- Extends: `plugin:@typescript-eslint/recommended`, `plugin:prettier/recommended`
- Key rules:
  - `@typescript-eslint/no-explicit-any`: warn
  - `@typescript-eslint/no-unused-vars`: ['warn', { argsIgnorePattern: '^_' }]

**Frontend (.eslintrc.json):**

- Extends: `eslint:recommended`, `plugin:@typescript-eslint/recommended`, `plugin:react-hooks/recommended`, `plugin:prettier/recommended`
- Design system enforcement (errors/warnings for):
  - No hardcoded hex colors (must use semantic tokens)
  - No hardcoded RGB/HSL colors
  - No Tailwind color scales (e.g., `bg-blue-500` - must use semantic tokens)
  - No `dark:` variants
  - No inline styles
  - No old UI component imports (must import from `@/design-system`)

## Import Organization

**Backend Order:**

1. NestJS/core imports: `@nestjs/common`, `@nestjs/core`
2. TypeORM imports: `typeorm`, `@nestjs/typeorm`
3. External packages: `class-validator`, `class-transformer`
4. Database entities: `@database/entities`
5. Shared types: `@shared/*`
6. Module-local imports (relative): `./`, `../`

**Frontend Order:**

1. React ecosystem: `react`, `react-dom`, `react-router-dom`
2. UI libraries: `@mui/material`, `@radix-ui/*`, `@tanstack/react-query`
3. Internal absolute imports: `@/`, `@features/`, `@components/`
4. Relative imports

**Path Aliases:**

**Backend (tsconfig + jest config):**

```
@/             → <rootDir>/
@config/       → <rootDir>/config/
@common/       → <rootDir>/common/
@modules/      → <rootDir>/modules/
@database/     → <rootDir>/database/
@jobs/         → <rootDir>/jobs/
@shared/       → <rootDir>/../shared/
```

**Frontend (vite.config.ts):**

```
@/             → ./src/
@components/   → ./src/components/
@config/       → ./src/config/
@features/     → ./src/features/
@hooks/        → ./src/hooks/
@services/     → ./src/services/
@stores/       → ./src/stores/
@utils/        → ./src/utils/
@types/        → ./src/types/
@pages/        → ./src/pages/
```

## Error Handling

**Backend (NestJS):**

- Use built-in HTTP exceptions: `NotFoundException`, `ConflictException`, `BadRequestException`, `UnauthorizedException`
- Custom exception filters for validation errors
- Class-validator DTOs with decorator-based validation
- Global exception filter for standardized error responses

**Frontend:**

- React Query for server state error handling
- Toast notifications via `sonner`: `toast.success()`, `toast.error()`
- Form validation via `react-hook-form` + `zod`

## Logging

**Backend:**

- Framework: `winston` with daily rotate file transport
- Logger instances per module via dependency injection
- Structured logging with context
- Error tracking: log levels (info, warn, error, debug)

**Frontend:**

- Console logging in development only
- Production builds strip `console.log` via terser

## Comments

**When to Comment:**

- JSDoc for public service methods: describes purpose, params, returns
- Inline comments for complex business logic
- TODO comments for technical debt (explicit, searchable)

**JSDoc/TSDoc:**

- Used on service classes and public methods
- Example: `/** Find user by ID */`

## Function Design

**Size:**

- Keep functions focused, single responsibility
- Complex operations extracted to private methods

**Parameters:**

- Use DTOs/objects for multiple parameters
- Limit primitive parameters to 3-4 max

**Return Values:**

- Always typed (Promise<T> for async)
- Return `null` or empty arrays appropriately

## Module Design

**Backend (NestJS):**

- Feature modules under `src/modules/`
- Each module has: controller, service, entity, dto, module
- Dependency injection via decorators

**Frontend (React):**

- Feature-based organization in `src/features/`
- Each feature has: `components/`, `hooks/`, `api/`, `types/`, `config/`
- Shared UI in `src/components/`

**Exports:**

- Barrel files (`index.ts`) for clean public APIs
- Named exports preferred

---

_Convention analysis: 2026-03-08_
