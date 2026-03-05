# Testing Patterns

**Analysis Date:** 2026-03-05

## Test Framework

**Backend:**
- Runner: **Jest** (v29.7.0)
- Config: Defined in `backend/package.json` under `jest` key
- Test pattern: `*.spec.ts`

**Frontend:**
- Runner: **Vitest** (v1.3.0)
- Config: Not found (uses Vitest defaults)
- Test pattern: Not established (no test files found)

**Run Commands:**

```bash
# Backend tests
cd backend && npm test              # Run all tests
cd backend && npm run test:watch    # Watch mode
cd backend && npm run test:cov      # Coverage
cd backend && npm run test:e2e      # E2E tests

# Frontend tests
cd frontend && npm test             # Run all tests
cd frontend && npm run test:ui      # UI mode
cd frontend && npm run test:cov     # Coverage
```

## Test File Organization

**Backend:**
- Location: Co-located with source files in `src/`
- Pattern: `*.spec.ts` suffix
- Example: `backend/src/modules/transactions/transactions.service.spec.ts`

**Frontend:**
- Location: Not established
- No test files found in the frontend directory
- Recommended pattern: `*.test.ts` or `*.test.tsx` co-located with components

## Test Structure

**Backend - Jest Pattern:**
```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TransactionsService } from './transactions.service';
import { Transaction } from '@database/entities';

describe('TransactionsService', () => {
  let service: TransactionsService;

  // Mock repositories
  const mockTransactionRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((transaction) => 
      Promise.resolve({ id: 'uuid', ...transaction })
    ),
    findOne: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: getRepositoryToken(Transaction),
          useValue: mockTransactionRepository,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a transaction', async () => {
      const createDto = { amount: 100, description: 'Test' };
      const result = await service.create('user-uuid', createDto as any);
      expect(result).toBeDefined();
    });
  });
});
```

**Frontend - Vitest Pattern:**
- Not established - no test files found in frontend

## Mocking

**Backend:**

1. **Repository Mocks:**
   ```typescript
   const mockTransactionRepository = {
     create: jest.fn().mockImplementation((dto) => dto),
     save: jest.fn().mockImplementation((transaction) => 
       Promise.resolve({ id: 'uuid', ...transaction })
     ),
     findOne: jest.fn().mockResolvedValue(null),
     find: jest.fn().mockResolvedValue([]),
   };
   ```

2. **Service Mocks:**
   ```typescript
   const mockAccountsService = {
     updateBalance: jest.fn().mockResolvedValue({}),
   };
   ```

3. **Queue Mocks (Bull):**
   ```typescript
   const mockQueue = {
     add: jest.fn().mockResolvedValue({}),
   };
   ```

4. **Database Transaction Mocks:**
   ```typescript
   const mockManager = {
     create: jest.fn().mockImplementation((entity, dto) => dto),
     save: jest.fn().mockImplementation((item) => 
       Promise.resolve({ id: 'uuid', ...item })
     ),
     getRepository: jest.fn().mockReturnValue({
       findOne: jest.fn().mockResolvedValue({ id: 'acc-uuid', userId: 'user-uuid' }),
     }),
   };
   
   const mockDataSource = {
     transaction: jest.fn().mockImplementation((cb) => cb(mockManager)),
     getRepository: jest.fn().mockReturnValue({...}),
   };
   ```

5. **NestJS Testing Module Providers:**
   ```typescript
   {
     provide: getRepositoryToken(Transaction),
     useValue: mockTransactionRepository,
   },
   {
     provide: AccountsService,
     useValue: mockAccountsService,
   },
   {
     provide: DataSource,
     useValue: mockDataSource,
   },
   ```

**Frontend:**
- Testing libraries available: `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event`
- No test files found to demonstrate patterns

## Fixtures and Factories

**Backend:**
- Test fixtures defined inline in test files using mock objects
- No centralized fixture files found

**Example:**
```typescript
const mockTransactionRepository = {
  create: jest.fn().mockImplementation((dto) => dto),
  save: jest.fn().mockImplementation((transaction) => 
    Promise.resolve({ id: 'uuid', ...transaction })
  ),
};
```

**Frontend:**
- No test fixtures found

## Coverage

**Requirements:** Not enforced - no coverage threshold configured

**View Coverage:**
```bash
# Backend
cd backend && npm run test:cov

# Frontend  
cd frontend && npm run test:cov
```

**Backend Coverage Config (from package.json):**
```json
{
  "collectCoverageFrom": ["**/*.(t|j)s"],
  "coverageDirectory": "../coverage"
}
```

## Test Types

**Unit Tests:**
- Scope: Individual services, controllers
- Approach: Mock dependencies, test business logic in isolation
- Example: Testing `TransactionsService.create()` with mocked repository

**Integration Tests:**
- Not extensively used
- Database transactions tested via mock DataSource

**E2E Tests:**
- Configuration: `backend/test/jest-e2e.json`
- Pattern: `*.e2e.spec.ts`
- Command: `npm run test:e2e`

**Frontend:**
- No established testing patterns
- Testing libraries installed but not utilized

## Common Patterns

**Async Testing:**
```typescript
it('should create a transaction and update account balance', async () => {
  const result = await service.create(userId, createDto);
  expect(result).toBeDefined();
  expect(mockDataSource.transaction).toHaveBeenCalled();
  expect(mockAccountsService.updateBalance).toHaveBeenCalled();
});
```

**Error Testing:**
- Not demonstrated in existing tests (no error test cases found)

**Testing Private Methods:**
- Not recommended; tests should focus on public API
- If needed, can test via public methods that use them

## Recommendations

1. **Frontend Testing:** Establish test file structure and patterns
   - Add tests for hooks: `frontend/src/hooks/*.test.ts`
   - Add tests for components: `frontend/src/features/**/*.test.tsx`
   - Add tests for utilities: `frontend/src/utils/*.test.ts`

2. **Backend Test Coverage:** Increase coverage beyond single service
   - Add controller tests
   - Add integration tests with real database (TestContainers)
   - Add error case tests

3. **E2E Testing:** Utilize existing `jest-e2e.json` configuration

4. **Test Utilities:** Create shared test utilities/fixtures
   - `backend/src/common/test-utils/`

---

*Testing analysis: 2026-03-05*
