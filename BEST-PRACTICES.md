# Best Practices Guide

This document outlines best practices for developing the Finance Management System (FMS), covering both Backend (NestJS) and Frontend (React + Vite).

---

## Table of Contents

1. [Backend Best Practices (NestJS)](#backend-best-practices-nestjs)
2. [Frontend Best Practices (React)](#frontend-best-practices-react)
3. [Shared Guidelines](#shared-guidelines)
4. [Security Best Practices](#security-best-practices)

---

## Backend Best Practices (NestJS)

### 1. Architecture & Project Structure

#### Modular Architecture

- Keep feature logic inside its module folder under `backend/src/modules/`
- Use feature modules to organize related functionality (e.g., `auth`, `transactions`, `reports`)
- Avoid cross-feature imports; use shared utilities/types in `shared/`

```typescript
// Recommended structure
src/
├── modules/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── dto/
│   │   └── strategies/
│   ├── transactions/
│   └── reports/
├── common/           # Shared decorators, guards, pipes
├── config/           # Configuration files
├── database/         # Migrations, seeds
└── shared/           # Types, interfaces (linked to ../shared)
```

#### Separation of Concerns

- **Controller**: Handle HTTP requests/responses, validation
- **Service**: Business logic, data manipulation
- **Repository/Entity**: Database operations (via TypeORM)
- **DTO**: Data transfer objects for input validation

```typescript
// Controller - Request handling only
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  findAll(@Query() query: PaginationDto) {
    return this.transactionsService.findAll(query);
  }
}

// Service - Business logic
@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async findAll(query: PaginationDto) {
    const { page = 1, limit = 20 } = query;
    return this.transactionRepo.find({
      skip: (page - 1) * limit,
      take: limit,
    });
  }
}
```

### 2. Database & TypeORM

#### Entity Design

- Use proper TypeORM decorators for relationships
- Always define indexes for frequently queried fields
- Use migrations for schema changes

```typescript
@Entity()
@Index(['userId', 'createdAt'])
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  userId: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: number;

  @ManyToOne(() => User, (user) => user.transactions)
  @JoinColumn({ name: 'userId' })
  user: User;

  @CreateDateColumn()
  @Index()
  createdAt: Date;
}
```

#### Migrations

- Always generate migrations for schema changes
- Test migrations locally before deploying

```bash
npm run migration:generate -- src/database/migrations/AddUserRole
npm run migration:run
```

### 3. Validation & Error Handling

#### Use DTOs with Validation

- Use `class-validator` and `class-transformer` for input validation
- Create separate DTOs for create, update, and query operations

```typescript
// Create DTO
export class CreateTransactionDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  description: string;

  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsEnum(TransactionType)
  type: TransactionType;

  @IsUUID()
  @IsOptional()
  categoryId?: string;
}

// Update DTO
export class UpdateTransactionDto {
  @IsString()
  @IsOptional()
  @MinLength(3)
  description?: string;

  @IsNumber()
  @IsOptional()
  @Min(0.01)
  amount?: number;
}
```

#### Global Exception Filter

- Implement custom exception filters for consistent error responses

```typescript
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const message = exception.getResponse();

    response.status(status).json({
      success: false,
      statusCode: status,
      message: typeof message === 'string' ? message : (message as any).message,
      timestamp: new Date().toISOString(),
    });
  }
}
```

### 4. Authentication & Authorization

#### JWT Authentication

- Use `@nestjs/jwt` for token management
- Implement refresh token rotation
- Store tokens securely (httpOnly cookies)

```typescript
@Injectable()
export class AuthService {
  async validateUser(email: string, pass: string): Promise<User> {
    const user = await this.userService.findByEmail(email);
    if (user && (await bcrypt.compare(pass, user.password))) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: User) {
    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: this.jwtService.sign(payload),
      refreshToken: this.jwtService.sign(payload, { expiresIn: '7d' }),
    };
  }
}
```

#### Guards & Permissions

- Use guards for route protection
- Implement role-based access control (RBAC)

```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.roles?.includes(role));
  }
}
```

### 5. Performance & Caching

#### Use Caching Strategically

- Use `@nestjs/cache-manager` with Redis for frequently accessed data
- Implement cache invalidation strategies

```typescript
@Injectable()
export class TransactionsService {
  @Cacheable({ ttl: 300, prefix: 'transactions' })
  async findAll(query: PaginationDto) {
    // This result will be cached for 5 minutes
    return this.transactionRepo.find({ ... });
  }

  @CacheInvalidate({ prefix: 'transactions' })
  async create(dto: CreateTransactionDto) {
    // Cache invalidates on new transaction
  }
}
```

#### Query Optimization

- Use TypeORM's `select` to fetch only needed fields
- Implement pagination for large datasets
- Use database indexes strategically

### 6. Logging & Monitoring

#### Structured Logging

- Use Winston for structured logging
- Log relevant context (userId, requestId, operation)

```typescript
@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  async create(dto: CreateTransactionDto, userId: string) {
    this.logger.log({
      message: 'Creating transaction',
      userId,
      amount: dto.amount,
    });
    // ... business logic
  }
}
```

### 7. API Documentation

#### Swagger/OpenAPI

- Use `@nestjs/swagger` for API documentation
- Document all endpoints with decorators

```typescript
@ApiTags('transactions')
@ApiBearerAuth()
@Controller('transactions')
export class TransactionsController {
  @Post()
  @ApiOperation({ summary: 'Create a new transaction' })
  @ApiResponse({ status: 201, description: 'Transaction created' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  create(@Body() dto: CreateTransactionDto) {
    // ...
  }
}
```

### 8. Testing

#### Unit Tests

- Test services in isolation with mocking
- Aim for >80% coverage on business logic

```typescript
describe('TransactionsService', () => {
  let service: TransactionsService;
  let mockRepo: MockType<Repository<Transaction>>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        { provide: getRepositoryToken(Transaction), useFactory: mockRepoFactory },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    mockRepo = module.get(getRepositoryToken(Transaction));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a transaction', async () => {
    mockRepo.save.mockResolvedValue({ id: '1', amount: 100 });
    const result = await service.create({ amount: 100 } as any);
    expect(result.amount).toBe(100);
  });
});
```

---

## Frontend Best Practices (React)

### 1. Project Structure

#### Feature-Based Organization

- Organize code by feature under `frontend/src/features/`
- Keep shared UI components in `frontend/src/components/`
- Use hooks for reusable logic

```typescript
src/
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── pages/
│   ├── transactions/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── pages/
│   └── reports/
├── components/        # Shared UI components
├── hooks/             # Shared hooks
├── lib/               # Utilities (axios, utils)
├── stores/            # Zustand stores
└── types/             # TypeScript types
```

### 2. State Management

#### TanStack Query (React Query)

- Use for server state (API data)
- Keep queries close to where they're used
- Use mutations for data modifications

```typescript
// Custom hook for data fetching
export function useTransactions(params: PaginationParams) {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => transactionApi.getAll(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
    keepPreviousData: true,
  });
}

// Mutation hook
export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: transactionApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Transaction created');
    },
  });
}
```

#### Zustand

- Use for client state (UI state, user preferences)
- Keep store slices focused and modular

```typescript
// Auth store
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));
```

### 3. Component Design

#### Component Patterns

- Use functional components with hooks
- Extract reusable logic into custom hooks
- Keep components small and focused

```typescript
// Bad: Large component with mixed concerns
function TransactionPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  // 500 lines of code...
}

// Good: Split into smaller components
function TransactionPage() {
  return (
    <div>
      <TransactionHeader />
      <TransactionFilters />
      <TransactionList />
      <TransactionPagination />
    </div>
  );
}
```

#### Component Props

- Use TypeScript interfaces for props
- Make props optional with defaults where appropriate

```typescript
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={cn(btnVariants({ variant, size }))} disabled={isLoading || props.disabled} {...props}>
      {isLoading ? <Spinner /> : children}
    </button>
  );
}
```

### 4. Form Handling

#### React Hook Form + Zod

- Use `react-hook-form` for form state management
- Use `zod` for schema validation

```typescript
// Schema
const transactionSchema = z.object({
  description: z.string().min(3, 'Description must be at least 3 characters'),
  amount: z.number().min(0.01, 'Amount must be greater than 0'),
  type: z.enum(['income', 'expense']),
  categoryId: z.string().uuid().optional(),
});

type TransactionFormData = z.infer<typeof transactionSchema>;

// Form Component
function TransactionForm() {
  const form = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
    },
  });

  const onSubmit = (data: TransactionFormData) => {
    console.log(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl><Input {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Submit</Button>
      </form>
    </Form>
  );
}
```

### 5. API Communication

#### Axios Instance

- Create configured axios instance with interceptors
- Handle errors consistently

```typescript
// lib/api.ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default api;
```

### 6. UI & Styling

#### Tailwind CSS

- Use Tailwind for styling (already configured)
- Use `clsx` and `tailwind-merge` for conditional classes

```typescript
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

// Usage
<div className={cn(
  'p-4 rounded-md',
  isActive && 'bg-blue-500',
  className
)} />
```

#### Radix UI + MUI

- Use Radix UI primitives for accessible components
- Use MUI for complex UI elements

### 7. Routing

#### React Router

- Use lazy loading for routes
- Implement protected routes with redirects

```typescript
const LoginPage = lazy(() => import('./features/auth/pages/LoginPage'));
const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage'));

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
```

### 8. Performance Optimization

#### Memoization

- Use `useMemo` for expensive calculations
- Use `useCallback` for function props
- Use `React.memo` for component optimization

```typescript
const TransactionList = memo(function TransactionList({
  transactions,
  onSelect
}: TransactionListProps) {
  const sortedTransactions = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)),
    [transactions]
  );

  const handleSelect = useCallback((id: string) => {
    onSelect(id);
  }, [onSelect]);

  return (
    <ul>
      {sortedTransactions.map((t) => (
        <TransactionItem key={t.id} transaction={t} onSelect={handleSelect} />
      ))}
    </ul>
  );
});
```

#### Virtualization

- Use `@tanstack/react-virtual` for large lists

### 9. Testing

#### Vitest + Testing Library

- Test components with React Testing Library
- Test hooks with @testing-library/react-hooks

```typescript
describe('TransactionForm', () => {
  it('should render form fields', () => {
    render(<TransactionForm />);
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/amount/i)).toBeInTheDocument();
  });

  it('should show validation errors', async () => {
    render(<TransactionForm />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /submit/i }));

    expect(await screen.findByText(/description must be at least 3/i)).toBeInTheDocument();
  });
});
```

### 10. Internationalization

#### i18next

- Use i18next for translations
- Keep translations in separate JSON files

```typescript
// Usage
import { useTranslation } from 'react-i18next';

function TransactionList() {
  const { t } = useTranslation();

  return (
    <h1>{t('transactions.list.title')}</h1>
  );
}

// Translation file (en.json)
{
  "transactions": {
    "list": {
      "title": "Transactions"
    }
  }
}
```

---

## Shared Guidelines

### TypeScript Usage

- Enable strict mode in `tsconfig.json`
- Avoid `any`, use proper types
- Use shared types in `shared/` package

```typescript
// Bad
function processData(data: any): any {
  return data.map((item: any) => item.value);
}

// Good
interface Transaction {
  id: string;
  amount: number;
  description: string;
}

function processData(data: Transaction[]): number {
  return data.reduce((sum, item) => sum + item.amount, 0);
}
```

### Code Formatting

- Use Prettier (already configured)
- Run formatting before commits

```bash
# Backend
cd backend && npm run format

# Frontend
cd frontend && npm run format
```

### Linting

- Run linting before commits

```bash
# Backend
cd backend && npm run lint

# Frontend
cd frontend && npm run lint
```

### Git Conventions

- Use Conventional Commits

```
feat: add transaction export functionality
fix: resolve pagination issue in transaction list
refactor: improve error handling in auth module
chore: update dependencies
```

---

## Security Best Practices

### Backend

1. **Never commit secrets** - Use `.env` files and environment variables
2. **Validate all input** - Use DTOs with `class-validator`
3. **Use parameterized queries** - Prevent SQL injection via TypeORM
4. **Implement rate limiting** - Use `@nestjs/throttler`
5. **Sanitize outputs** - Prevent XSS in API responses
6. **Use HTTPS** - Enforce SSL/TLS in production

### Frontend

1. **Store tokens securely** - Use httpOnly cookies or memory
2. **Validate form inputs** - Use Zod schemas
3. **Sanitize user content** - Prevent XSS attacks
4. **Implement CSP** - Content Security Policy headers

### General

1. **Keep dependencies updated** - Regular security patches
2. **Use secure authentication** - JWT with short expiration
3. **Implement CSRF protection** - Anti-forgery tokens
4. **Log security events** - Failed logins, suspicious activity
