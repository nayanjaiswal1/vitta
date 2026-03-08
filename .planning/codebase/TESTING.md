# Testing Patterns

**Analysis Date:** 2026-03-08

## Test Framework

### Backend

**Runner:** Jest 29.7.0

- Config: Inline in `package.json` (lines 152-177)
- Pattern: `*.spec.ts`

**Commands:**

```bash
npm test                           # Run all tests
npm run test:watch                # Watch mode
npm run test:cov                  # Coverage report
npm run test:e2e                 # E2E tests (jest-e2e.json)
```

**Key Config:**

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": "src",
  "testRegex": ".*\\.spec\\.ts$",
  "transform": {
    "^.+\\.(t|j)s$": "ts-jest"
  },
  "collectCoverageFrom": ["**/*.(t|j)s"],
  "moduleNameMapper": {
    "^@/(.*)$": "<rootDir>/$1",
    "^@config/(.*)$": "<rootDir>/config/$1",
    "^@common/(.*)$": "<rootDir>/common/$1",
    "^@modules/(.*)$": "<rootDir>/modules/$1",
    "^@database/(.*)$": "<rootDir>/database/$1",
    "^@jobs/(.*)$": "<rootDir>/jobs/$1",
    "^@shared/(.*)$": "<rootDir>/../shared/$1"
  },
  "coverageDirectory": "../coverage",
  "testEnvironment": "node"
}
```

### Frontend

**Runner:** Vitest 1.3.0

- Config: Inline in `vite.config.ts` (lines 196-200)
- Pattern: `*.spec.ts`, `*.spec.tsx`

**Commands:**

```bash
npm test               # Run all tests
npm run test:ui        # UI mode
npm run test:cov       # Coverage report
```

**Key Config (vite.config.ts):**

```typescript
test: {
  environment: 'jsdom',
  globals: true,
  setupFiles: './src/test/setup.ts',
}
```

**Test Setup:**

- File: `frontend/src/test/setup.ts`
- Imports: `@testing-library/jest-dom`

## Test File Organization

**Backend:**

- Location: Co-located with source files in `src/modules/*/`
- Example: `src/modules/transactions/transactions.service.spec.ts`
- E2E tests: `test/` directory with `jest-e2e.json`

**Frontend:**

- Location: Co-located with components
- Example: `src/features/transactions/components/TransactionDetailDrawer.spec.tsx`
- Setup: `src/test/setup.ts`

## Test Structure

### Backend (Jest)

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ServiceName } from './serviceName.service';
import { EntityName } from '@database/entities';

describe('ServiceName', () => {
  let service: ServiceName;

  // Mock repositories
  const mockRepository = {
    create: jest.fn().mockImplementation((dto) => dto),
    save: jest.fn().mockImplementation((entity) => Promise.resolve({ id: 'uuid', ...entity })),
    findOne: jest.fn(),
    find: jest.fn(),
  };

  // Setup
  beforeEach(async () => {
    jest.clearAllMocks(); // Important: clear mocks before each test

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServiceName,
        {
          provide: getRepositoryToken(EntityName),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<ServiceName>(ServiceName);
  });

  // Test existence
  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // Describe blocks for each method
  describe('methodName', () => {
    it('should do something specific', async () => {
      const result = await service.methodName(param);
      expect(result).toBeDefined();
    });
  });
});
```

### Frontend (Vitest)

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import ComponentName from './ComponentName';

// Mock external dependencies
vi.mock('@/services/api', () => ({
  apiMethod: vi.fn().mockResolvedValue({}),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe('ComponentName', () => {
  it('renders and handles interaction', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <ComponentName prop="value" />
      </QueryClientProvider>
    );

    expect(screen.getByText('Expected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Action' }));

    await waitFor(() => {
      expect(mockFn).toHaveBeenCalled();
    });
  });
});
```

## Mocking

### Backend Mocking Patterns

**Repository Mocks:**

```typescript
const mockTransactionRepository = {
  create: jest.fn().mockImplementation((dto) => dto),
  save: jest
    .fn()
    .mockImplementation((transaction) => Promise.resolve({ id: 'uuid', ...transaction })),
  findOne: jest.fn(),
  find: jest.fn(),
};
```

**Service Mocks:**

```typescript
const mockAccountsService = {
  updateBalance: jest.fn().mockResolvedValue({}),
};
```

**Queue Mocks (Bull):**

```typescript
const mockQueue = {
  add: jest.fn().mockResolvedValue({}),
};
```

**DataSource Mocks (TypeORM transactions):**

```typescript
const mockDataSource = {
  transaction: jest.fn().mockImplementation((cb) => cb(mockManager)),
  getRepository: jest.fn().mockReturnValue({...}),
};
```

### Frontend Mocking Patterns

**API Mocks:**

```typescript
vi.mock('@/services/api', () => ({
  transactionsApi: {
    update: vi.fn().mockResolvedValue({}),
    recordSettlement: vi.fn().mockResolvedValue({}),
  },
}));
```

**Toast Mocks:**

```typescript
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));
```

**What to Mock:**

- External API calls (`@/services/api`)
- Toast notifications (`sonner`)
- Complex third-party libraries
- Services with external dependencies

**What NOT to Mock:**

- Simple utility functions
- Components being tested
- Basic React hooks (`useState`, `useEffect` tested via component tests)

## Fixtures and Factories

**Backend:**

- Inline test data in test files
- Complex mocks created in `beforeEach` or within test

**Frontend:**

- Inline mock data passed as props
- No formal fixture files observed

## Coverage

**Backend:**

- Target: Not explicitly enforced
- Command: `npm run test:cov`
- Output: `coverage/` directory
- Collects from: All `.ts` files in `src/`

**Frontend:**

- Target: Not explicitly enforced
- Command: `npm run test:cov` or `npm run test:coverage`
- Configured via Vitest

**View Coverage:**

```bash
# Backend
cd backend && npm run test:cov

# Frontend
cd frontend && npm run test:cov
```

## Test Types

### Unit Tests

**Backend:**

- Services tested in isolation
- Repository methods mocked
- Focus on business logic

**Frontend:**

- Component rendering
- User interaction flows
- State updates

### Integration Tests

**Backend:**

- E2E tests in `test/` directory
- Full request/response cycle with `supertest`

### E2E Tests

**Frontend:**

- Not extensively used currently
- Focus on component-level testing via Vitest

## Common Patterns

### Async Testing (Backend)

```typescript
it('should create a transaction', async () => {
  const result = await service.create(userId, createDto);
  expect(result).toBeDefined();
  expect(mockDataSource.transaction).toHaveBeenCalled();
});
```

### Async Testing (Frontend)

```typescript
await user.click(screen.getByRole('button', { name: 'Save' }));

await waitFor(() => {
  expect(mockApiCall).toHaveBeenCalledWith(expectedParams);
});
```

### Error Testing

```typescript
it('rejects stale transaction versions', async () => {
  await expect(service.update('uuid', 'user-uuid', { version: 2 })).rejects.toBeInstanceOf(
    ConflictException,
  );
});
```

### Version Conflict Testing

```typescript
it('strips reserved metadata keys from updates', async () => {
  await service.update('uuid', 'user-uuid', {
    version: 3,
    metadata: { ownerUserId: 'malicious-user', customFlag: true },
  });

  expect(repository.save).toHaveBeenCalledWith(
    expect.objectContaining({
      metadata: expect.not.objectContaining({
        metadata: expect.objectContaining({ ownerUserId: 'malicious-user' }),
      }),
    }),
  );
});
```

---

_Testing analysis: 2026-03-08_
