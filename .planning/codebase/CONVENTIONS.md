# Coding Conventions

**Analysis Date:** 2026-03-05

## Naming Patterns

**Files:**
- Backend services/controllers: `PascalCase` - e.g., `TransactionsService.ts`, `TransactionsController.ts`
- Backend modules: `PascalCase` - e.g., `TransactionsModule.ts`
- Backend entities: `PascalCase` - e.g., `Transaction.entity.ts`
- Backend DTOs: `PascalCase` - e.g., `CreateTransactionDto.ts`
- Frontend components: `PascalCase` - e.g., `TransactionModal.tsx`
- Frontend pages: `PascalCase` - e.g., `TransactionsPage.tsx`
- Frontend hooks: `camelCase` with `use` prefix - e.g., `useCurrency.ts`, `useConfirm.ts`
- Frontend utilities: `camelCase` - e.g., `currency.ts`

**Functions:**
- Backend: `camelCase` - e.g., `findAll()`, `createTransaction()`
- Frontend: `camelCase` - e.g., `handleSubmit()`, `formatCurrency()`
- React component functions: `PascalCase` - e.g., `function TransactionsPage()`

**Variables:**
- All contexts: `camelCase` - e.g., `userId`, `transactionList`
- Private class properties: `camelCase` with optional `_` prefix - e.g., `private readonly logger`

**Types:**
- TypeScript interfaces/enums: `PascalCase` - e.g., `TransactionType`, `CreateTransactionDto`
- Frontend type definitions: `PascalCase` - e.g., `TransactionFilters`

## Code Style

**Formatting:**
- Tool: **Prettier** (enforced)
- Configuration: `.prettierrc` at project root
  - Single quotes: `true`
  - Trailing commas: `all`
  - Semicolons: `true`
  - Print width: `100`
  - Tab width: `2`
  - Use tabs: `false`
  - Arrow parens: `always`
  - End of line: `lf`

**Linting:**
- Backend: **ESLint** with `@typescript-eslint`
  - Config: `backend/.eslintrc.js`
  - Key rules:
    - `@typescript-eslint/no-explicit-any`: `warn`
    - `@typescript-eslint/no-unused-vars`: `["warn", { "argsIgnorePattern": "^_" }]`
    - Interface name prefix: `off`
    - Explicit function return type: `off`
    - Explicit module boundary types: `off`

- Frontend: **ESLint** with `@typescript-eslint` and `react-hooks`
  - Config: `frontend/.eslintrc.json`
  - Key rules:
    - `@typescript-eslint/no-explicit-any`: `off`
    - `@typescript-eslint/no-unused-vars`: `["warn", { "argsIgnorePattern": "^_" }]`
    - `react-hooks/exhaustive-deps`: `warn`
    - Design system enforcement: Hardcoded colors, inline styles, and Tailwind color scales are restricted

**TypeScript Configuration:**
- Backend: `backend/tsconfig.json`
  - Target: `ES2021`
  - Strict: `false`
  - Paths: `@/*`, `@config/*`, `@common/*`, `@modules/*`, `@database/*`, `@jobs/*`

- Frontend: `frontend/tsconfig.json`
  - Target: `ES2020`
  - Strict: `false`
  - Paths: `@/*`, `@components/*`, `@config/*`, `@features/*`, `@hooks/*`, `@services/*`, `@stores/*`, `@utils/*`, `@types/*`, `@shared/*`

## Import Organization

**Order:**
1. External libraries (React, NestJS, etc.)
2. Path aliases (`@/*`)
3. Relative imports (local modules)
4. Type imports

**Path Aliases:**
- Backend uses: `@/`, `@config/`, `@common/`, `@modules/`, `@database/`, `@jobs/`, `@shared/`
- Frontend uses: `@/`, `@components/`, `@config/`, `@features/`, `@hooks/`, `@services/`, `@stores/`, `@utils/`, `@types/`, `@shared/`

**Example (Backend):**
```typescript
import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '@database/entities';
import { AccountsService } from '../accounts/accounts.service';
import { CreateTransactionDto } from './dto/transaction.dto';
```

**Example (Frontend):**
```typescript
import { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { transactionsApi, accountsApi } from '@services/api';
import TransactionModal from '../components/TransactionModal';
import { useConfirm } from '@/hooks/useConfirm';
```

## Error Handling

**Backend (NestJS):**
- Uses NestJS built-in exceptions: `NotFoundException`, `BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `InternalServerErrorException`
- Custom error handling via service layer throwing appropriate exceptions
- Example:
  ```typescript
  if (!account) {
    throw new BadRequestException('Account not found or access denied');
  }
  ```

**Frontend:**
- Uses React Query for async state management
- Error handling via `react-hot-toast` for notifications
- Example:
  ```typescript
  import { toast } from 'react-hot-toast';
  toast.error('Failed to load transactions');
  ```

## Logging

**Backend:**
- Framework: **Winston** with daily rotate file transport
- Pattern: Class-based logger using `Logger` from `@nestjs/common`
- Example:
  ```typescript
  @Injectable()
  export class TransactionsService {
    private readonly logger = new Logger(TransactionsService.name);
    
    // Usage:
    this.logger.log(`Transaction created: ${transaction.id}`);
    this.logger.error(`Failed to create transaction: ${error.message}`, error.stack);
    this.logger.warn(`Account mismatch detected: ${warning}`);
    this.logger.debug(`Processing transaction: ${transactionId}`);
  }
  ```

**Frontend:**
- No structured logging framework
- Uses console for development debugging

## Comments

**When to Comment:**
- JSDoc comments for public methods and classes
- Inline comments for complex business logic
- TODO/FIXME comments for technical debt
- Example:
  ```typescript
  /**
   * Find user by ID
   * @param id - The user UUID
   * @returns User object or null if not found
   */
  async findById(id: string): Promise<User | null> {
    // Validate account ownership BEFORE starting transaction
    const account = await accountRepository.findOne({...});
  }
  ```

## Function Design

**Size:** No strict limits, but functions should be reasonably sized with single responsibility

**Parameters:**
- Backend DTOs use class-validator for validation
- Frontend uses react-hook-form with Zod resolvers

**Return Values:**
- Backend: Return Promises (async/await) for database operations
- Frontend: Return data from React Query hooks

## Module Design

**Backend (NestJS):**
- Module pattern: Controllers handle HTTP, Services handle business logic
- Dependency injection via constructor
- Example:
  ```typescript
  @Injectable()
  export class TransactionsService {
    constructor(
      @InjectRepository(Transaction)
      private transactionRepository: Repository<Transaction>,
      private accountsService: AccountsService,
    ) {}
  }
  ```

**Frontend:**
- Feature-based directory structure: `frontend/src/features/{feature}/`
- Components organized in: `components/`, `pages/`, `hooks/`, `config/`
- State management via Zustand stores and React Query

**Exports:**
- Named exports preferred for services and utilities
- Default exports for React page components

**Barrel Files:** Not heavily used; direct imports preferred

---

*Convention analysis: 2026-03-05*
