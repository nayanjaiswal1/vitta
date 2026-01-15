# Claude Agent Development Guide

## 🚨 CRITICAL POLICIES (READ FIRST)

### 1. Code Quality Requirements

**BEFORE reading this guide, ALL AI agents MUST read and follow:**

📋 **[Linting Rules (MANDATORY)](./.claude/linting-rules.md)** - ESLint & Prettier enforcement

AI agents MUST verify compliance with:
1. ✅ ESLint rules (no-explicit-any, no-unused-vars, etc.)
2. ✅ Prettier formatting (quotes, semicolons, commas, line length)
3. ✅ TypeScript strict mode (no `any`, proper types)
4. ✅ Import organization (external → internal → relative)
5. ✅ Project-specific patterns and conventions

**Code that violates linting rules will be automatically rejected.**

### 2. 🚫 MINIMAL FILE CREATION

- ❌ DO NOT create new `.md` files without user request
- ✅ UPDATE existing files instead
- ✅ Keep edits minimal - only essential information
- ❌ DO NOT add unnecessary examples, explanations, or formatting
- ✅ Be concise and direct

---

## Overview

This guide provides instructions for developing with Claude Code agents in the Financial Management System project. Claude Code agents can help automate development tasks, analyze code, and assist with complex operations.

All code generated MUST pass ESLint and Prettier checks before being considered valid.

## Agent Capabilities

### Code Analysis
- Review code for best practices
- Identify potential bugs and security issues
- Suggest performance optimizations
- Analyze dependencies and imports

### Development Tasks
- Generate boilerplate code
- Create database migrations
- Write unit and integration tests
- Implement new features following project patterns

### Documentation
- Update existing documentation files only
- Keep changes minimal and concise
- Avoid creating new markdown files

### Refactoring
- Modernize code patterns
- Extract reusable components
- Optimize imports and dependencies
- Improve code organization

## Working with This Project

### Project Structure Understanding

When working on this project, agents should understand:

1. **Backend Architecture (NestJS)**
   - Modular structure under `backend/src/modules/`
   - Each module has controllers, services, DTOs, and entities
   - Database entities in `backend/src/database/entities/`
   - Migrations in `backend/src/database/migrations/`

2. **Frontend Architecture (React)**
   - Feature-based structure under `frontend/src/features/`
   - Shared components in `frontend/src/components/`
   - API services in `frontend/src/services/`
   - State management with Zustand in `frontend/src/stores/`

3. **Database**
   - PostgreSQL with TypeORM
   - Entities follow a consistent pattern
   - Migrations are used for all schema changes
   - No direct SQL queries - use TypeORM query builders

### Common Agent Tasks

#### 1. Creating a New Module

**Prompt Example:**
```
Create a new module called "savings-goals" with the following features:
- CRUD operations for savings goals
- Track progress towards goals
- Set target amounts and deadlines
- Link to categories

Follow the existing project patterns in the transactions module.
```

**Expected Output:**
- Module directory structure
- Entity definition with proper decorators
- DTOs for create, update, and query operations
- Service with business logic
- Controller with REST endpoints
- Module file with proper imports
- Basic tests

#### 2. Adding Database Migration

**Prompt Example:**
```
Create a migration to add a "notes" field (text, nullable) to the transactions table.
```

**Expected Output:**
- Migration file with proper timestamp
- Up method to add column
- Down method to remove column
- Following TypeORM migration patterns

#### 3. Implementing New Feature

**Prompt Example:**
```
Add a feature to export transactions to CSV format.
Include filtering by date range and category.
Add proper error handling and validation.
```

**Expected Output:**
- Service method for CSV generation
- Controller endpoint
- DTO for filter parameters
- Proper error handling
- Tests for the feature

#### 4. Code Review

**Prompt Example:**
```
Review the payment processing service for:
- Security vulnerabilities
- Error handling completeness
- Performance issues
- Best practices compliance
```

**Expected Output:**
- List of issues found
- Severity rating for each issue
- Specific recommendations
- Code examples for fixes

### Agent Best Practices

#### 0. MANDATORY: Linting Compliance (ALWAYS FIRST)

Before any code generation, AI agents MUST:

```typescript
// ❌ BAD - Will fail ESLint
function getData(params: any) {  // 'any' not allowed
  const result = something()     // no semicolon
  const unused = 123            // unused variable
  return result
}

// ✅ GOOD - Passes ESLint
function getData(params: GetDataParams): Promise<DataResult> {
  const result = await fetchData(params);
  return result;
}
```

**Pre-Code Checklist:**
- [ ] Read linting-rules.md
- [ ] No `any` types
- [ ] No unused variables/imports
- [ ] Single quotes used
- [ ] Semicolons present
- [ ] Trailing commas added
- [ ] Lines under 100 chars
- [ ] Proper import organization

#### 1. Always Check Context
- Read existing code before generating new code
- Follow established patterns and conventions
- Use existing utilities and helpers
- Maintain consistent naming
- **Verify linting compliance of existing code patterns**

#### 2. Maintain Type Safety
```typescript
// Good - Proper typing
interface CreateTransactionDto {
  amount: number;
  categoryId: string;
  description: string;
  date: Date;
}

// Bad - Using any
function processTransaction(data: any) {
  // ...
}
```

#### 3. Handle Errors Properly
```typescript
// Good - Specific error handling
try {
  const result = await this.service.process(data);
  return result;
} catch (error) {
  if (error instanceof NotFoundException) {
    throw new NotFoundException('Resource not found');
  }
  this.logger.error(`Processing failed: ${error.message}`, error.stack);
  throw new InternalServerErrorException('Processing failed');
}

// Bad - Generic error handling
try {
  const result = await this.service.process(data);
  return result;
} catch (error) {
  throw error;
}
```

#### 4. Write Testable Code
```typescript
// Good - Dependency injection, testable
@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepo: Repository<Transaction>,
    private categoryService: CategoryService,
  ) {}

  async create(dto: CreateTransactionDto) {
    // Logic here
  }
}

// Bad - Hard dependencies, difficult to test
export class TransactionService {
  private transactionRepo = new TransactionRepository();

  async create(dto: CreateTransactionDto) {
    // Logic here
  }
}
```

### AI-Specific Considerations

#### OpenAI Integration
When working with OpenAI features:

1. **Prompt Engineering**
   - Be specific and provide context
   - Use system messages for behavior
   - Include examples in prompts
   - Test prompts thoroughly

2. **Error Handling**
   ```typescript
   try {
     const completion = await this.openai.chat.completions.create({
       model: 'gpt-4',
       messages: [...],
     });
     return completion;
   } catch (error) {
     if (error.status === 429) {
       // Rate limit - implement retry logic
     } else if (error.status === 500) {
       // OpenAI server error
     }
     this.logger.error('OpenAI API error', error);
     throw new ServiceUnavailableException('AI service temporarily unavailable');
   }
   ```

3. **Token Management**
   - Monitor token usage
   - Implement token counting
   - Set appropriate max_tokens
   - Use streaming for long responses

4. **Caching**
   - Cache common prompts
   - Store embeddings for reuse
   - Implement response caching
   - Use Redis for distributed caching

### Database Operations

#### Creating Entities
```typescript
@Entity('savings_goals')
@Index(['userId', 'status'])
export class SavingsGoal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, user => user.savingsGoals, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  targetAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  currentAmount: number;

  @Column({ type: 'date', nullable: true })
  targetDate: Date;

  @Column({ type: 'enum', enum: GoalStatus, default: GoalStatus.ACTIVE })
  status: GoalStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

#### Query Patterns
```typescript
// Simple find
const goals = await this.savingsGoalRepo.find({
  where: { userId, status: GoalStatus.ACTIVE },
  order: { targetDate: 'ASC' },
});

// Complex query with relations
const goal = await this.savingsGoalRepo
  .createQueryBuilder('goal')
  .leftJoinAndSelect('goal.user', 'user')
  .leftJoinAndSelect('goal.category', 'category')
  .where('goal.id = :id', { id })
  .andWhere('goal.userId = :userId', { userId })
  .getOne();

// Aggregations
const progress = await this.savingsGoalRepo
  .createQueryBuilder('goal')
  .select('SUM(goal.currentAmount)', 'total')
  .where('goal.userId = :userId', { userId })
  .getRawOne();
```

### Frontend Components

#### React Query Integration
```typescript
// Query
export function useSavingsGoals() {
  return useQuery({
    queryKey: ['savingsGoals'],
    queryFn: () => api.savingsGoals.getAll(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Mutation
export function useCreateSavingsGoal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSavingsGoalDto) =>
      api.savingsGoals.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savingsGoals'] });
      toast.success('Savings goal created!');
    },
    onError: (error) => {
      toast.error(`Failed to create goal: ${error.message}`);
    },
  });
}
```

#### Component Pattern
```typescript
interface SavingsGoalCardProps {
  goal: SavingsGoal;
  onUpdate?: (goal: SavingsGoal) => void;
}

export function SavingsGoalCard({ goal, onUpdate }: SavingsGoalCardProps) {
  const progress = (goal.currentAmount / goal.targetAmount) * 100;
  const updateMutation = useUpdateSavingsGoal();

  const handleUpdate = (data: UpdateSavingsGoalDto) => {
    updateMutation.mutate(
      { id: goal.id, data },
      { onSuccess: (updated) => onUpdate?.(updated) }
    );
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold">{goal.name}</h3>
      <div className="mt-4">
        <div className="flex justify-between text-sm text-gray-600">
          <span>${goal.currentAmount.toFixed(2)}</span>
          <span>${goal.targetAmount.toFixed(2)}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
```

### Testing Guidelines

#### Unit Tests
```typescript
describe('SavingsGoalService', () => {
  let service: SavingsGoalService;
  let repository: Repository<SavingsGoal>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        SavingsGoalService,
        {
          provide: getRepositoryToken(SavingsGoal),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SavingsGoalService>(SavingsGoalService);
    repository = module.get(getRepositoryToken(SavingsGoal));
  });

  it('should create a savings goal', async () => {
    const dto: CreateSavingsGoalDto = {
      name: 'Emergency Fund',
      targetAmount: 10000,
      targetDate: new Date('2025-12-31'),
    };

    const savedGoal = { id: '1', ...dto };
    jest.spyOn(repository, 'create').mockReturnValue(savedGoal as any);
    jest.spyOn(repository, 'save').mockResolvedValue(savedGoal as any);

    const result = await service.create('user-1', dto);

    expect(repository.create).toHaveBeenCalledWith({
      userId: 'user-1',
      ...dto,
    });
    expect(repository.save).toHaveBeenCalled();
    expect(result).toEqual(savedGoal);
  });
});
```

### Security Checklist

When implementing features, ensure:

- [ ] Input validation with class-validator
- [ ] Authorization checks (user owns resource)
- [ ] SQL injection prevention (use TypeORM, no raw queries)
- [ ] XSS prevention (sanitize inputs)
- [ ] CSRF protection (use tokens)
- [ ] Rate limiting on sensitive endpoints
- [ ] Proper error messages (no sensitive info leak)
- [ ] Secure password handling (bcrypt)
- [ ] JWT token validation
- [ ] HTTPS in production

### Performance Optimization

#### Database
- Add indexes for frequently queried fields
- Use select to fetch only needed fields
- Implement pagination for large datasets
- Use database-level aggregations
- Cache frequently accessed data

#### API
- Implement response caching
- Use compression middleware
- Optimize payload size
- Implement request batching
- Use CDN for static assets

#### Frontend
- Code splitting and lazy loading
- Optimize bundle size
- Implement virtual scrolling
- Debounce expensive operations
- Use React.memo for expensive components

### Debugging Tips

#### Backend
```typescript
// Enable detailed logging
this.logger.debug('Processing transaction', { userId, amount, categoryId });

// Use debugging breakpoints
debugger; // In development only

// Query logging
// In database config
logging: process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
```

#### Frontend
```typescript
// React Query DevTools
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// In App.tsx
<ReactQueryDevtools initialIsOpen={false} />

// Console logging with context
console.log('[SavingsGoals]', 'Creating goal:', goalData);
```

### Deployment Considerations

#### Pre-deployment Checklist
- [ ] All TypeScript errors resolved
- [ ] Tests passing (unit, integration, e2e)
- [ ] Database migrations tested
- [ ] Environment variables configured
- [ ] Security audit completed
- [ ] Performance testing done
- [ ] Documentation updated
- [ ] Changelog updated

#### Production Settings
```env
NODE_ENV=production
LOG_LEVEL=error
DATABASE_SSL=true
JWT_SECRET=<strong-secret>
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100
CORS_ORIGIN=https://yourdomain.com
```

## Conclusion

When working with Claude Code on this project:

1. **Understand the context** - Read existing code first
2. **Follow patterns** - Use established conventions
3. **Write tests** - Ensure code quality
4. **Document changes** - Keep docs updated
5. **Security first** - Always validate and sanitize
6. **Performance matters** - Optimize when needed
7. **Error handling** - Handle failures gracefully
8. **Type safety** - Use TypeScript properly

For questions or clarifications, refer to the main documentation or create an issue in the repository.
