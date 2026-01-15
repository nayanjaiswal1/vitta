# Claude Code Rules and Guidelines

## Project Overview

This is an AI-based Financial Management System (FMS) built with:
- **Backend**: NestJS, TypeORM, PostgreSQL, Redis
- **Frontend**: React, TypeScript, Vite, TailwindCSS
- **AI Integration**: OpenAI API for intelligent features

## Code Style and Standards

### TypeScript
- Use strict mode for all TypeScript files
- Define proper types for all data structures
- Avoid `any` type - use `unknown` or proper types
- Use interfaces for object shapes
- Use enums for constants
- Prefer type inference where clear

### Naming Conventions
- **Files**: kebab-case (e.g., `user-profile.service.ts`)
- **Classes**: PascalCase (e.g., `UserProfileService`)
- **Functions/Variables**: camelCase (e.g., `getUserProfile`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_FILE_SIZE`)
- **Interfaces**: PascalCase with 'I' prefix optional (e.g., `User` or `IUser`)
- **Enums**: PascalCase (e.g., `UserRole`)

### Import Organization
```typescript
// 1. External dependencies
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

// 2. Internal aliases
import { User } from '@database/entities';

// 3. Relative imports
import { UserDto } from './dto/user.dto';
```

## Backend Guidelines

### Module Structure
Each feature module follows this structure:
```
modules/
└── feature-name/
    ├── dto/                    # Data Transfer Objects
    ├── entities/               # Database entities
    ├── feature.controller.ts   # REST endpoints
    ├── feature.service.ts      # Business logic
    ├── feature.module.ts       # Module definition
    └── feature.spec.ts         # Tests
```

### Service Layer
- Keep services focused and single-responsibility
- Use dependency injection
- Implement proper error handling
- Log important operations
- Use transactions for multi-step database operations

### Controller Layer
- Keep controllers thin - delegate to services
- Use DTOs for request/response validation
- Use Swagger decorators for API documentation
- Implement proper HTTP status codes
- Use guards for authentication/authorization

### Database
- Use migrations for all schema changes
- Never use `synchronize: true` in production
- Use indexes for frequently queried fields
- Implement soft deletes where appropriate
- Use transactions for data integrity

### Error Handling
```typescript
// Use NestJS exceptions
throw new NotFoundException('User not found');
throw new BadRequestException('Invalid input');
throw new UnauthorizedException('Access denied');

// Log errors with context
this.logger.error(`Failed to process: ${error.message}`, error.stack);
```

## Frontend Guidelines

### Component Structure
```typescript
// 1. Imports
import { useState, useEffect } from 'react';

// 2. Types/Interfaces
interface Props {
  userId: string;
}

// 3. Component
export function UserProfile({ userId }: Props) {
  // 4. State
  const [user, setUser] = useState<User | null>(null);

  // 5. Effects
  useEffect(() => {
    loadUser();
  }, [userId]);

  // 6. Handlers
  const loadUser = async () => {
    // ...
  };

  // 7. Render
  return <div>...</div>;
}
```

### State Management
- Use Zustand for global state
- Use React Query for server state
- Keep component state local when possible
- Avoid prop drilling - use context or global state

### API Integration
```typescript
// Use React Query for all API calls
const { data, isLoading, error } = useQuery({
  queryKey: ['user', userId],
  queryFn: () => api.users.getById(userId),
});

// Mutations
const mutation = useMutation({
  mutationFn: api.users.update,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['users'] });
  },
});
```

## Security Best Practices

### Authentication
- Use JWT tokens with proper expiration
- Implement refresh token rotation
- Store tokens securely (httpOnly cookies)
- Validate all user inputs
- Sanitize data before storage

### Authorization
- Implement role-based access control (RBAC)
- Use guards for route protection
- Validate ownership for resources
- Implement rate limiting

### Data Protection
- Hash passwords with bcrypt
- Encrypt sensitive data at rest
- Use parameterized queries (TypeORM handles this)
- Implement CORS properly
- Use HTTPS in production

## Testing Guidelines

### Unit Tests
- Test business logic in services
- Mock dependencies
- Aim for >80% coverage for critical paths
- Use descriptive test names

### Integration Tests
- Test API endpoints
- Use test database
- Test authentication flows
- Test error scenarios

### E2E Tests
- Test critical user journeys
- Test cross-module interactions
- Use realistic data

## Performance Optimization

### Backend
- Use indexes for database queries
- Implement caching with Redis
- Use pagination for large datasets
- Implement database query optimization
- Use bulk operations where possible

### Frontend
- Lazy load routes and components
- Optimize images and assets
- Implement virtualization for long lists
- Debounce expensive operations
- Use React.memo for expensive components

## Git Workflow

### Commits
- Write clear, descriptive commit messages
- Use conventional commit format
- Keep commits atomic and focused
- Reference issue numbers in commits

### Branches
- `main` - production code
- `develop` - development code
- `feature/*` - new features
- `fix/*` - bug fixes
- `hotfix/*` - urgent production fixes

### Pull Requests
- Write clear PR descriptions
- Link related issues
- Ensure all tests pass
- Request reviews from team members
- Update documentation if needed

## Documentation

### Code Comments
- Document complex logic
- Explain "why" not "what"
- Keep comments up to date
- Use JSDoc for public APIs

### API Documentation
- Use Swagger/OpenAPI annotations
- Document all endpoints
- Include request/response examples
- Document error responses

## AI Integration Guidelines

### OpenAI Usage
- Implement proper error handling
- Use streaming for long responses
- Implement rate limiting
- Cache responses when appropriate
- Monitor token usage

### Prompts
- Be specific and clear
- Provide context
- Use system messages for behavior
- Test prompts thoroughly

## Environment Variables

### Required Variables
```env
# Backend
NODE_ENV=development
PORT=3000
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=fms_user
DATABASE_PASSWORD=fms_password
DATABASE_NAME=fms_db
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-secret-key
OPENAI_API_KEY=your-openai-key

# Frontend
VITE_API_URL=http://localhost:3000/api
VITE_ENABLE_AI_FEATURES=true
```

## Deployment

### Pre-deployment Checklist
- [ ] All tests passing
- [ ] No TypeScript errors
- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] Dependencies updated
- [ ] Security audit completed
- [ ] Documentation updated

### Production Considerations
- Use production-grade database
- Enable SSL/TLS
- Configure proper CORS
- Set up monitoring and logging
- Implement backup strategy
- Use CDN for static assets
- Configure rate limiting
- Set up error tracking

## Common Patterns

### Repository Pattern
```typescript
@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return this.userRepository.find();
  }
}
```

### DTO Validation
```typescript
export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsOptional()
  @IsString()
  firstName?: string;
}
```

### Custom Decorators
```typescript
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
```

## Troubleshooting

### Common Issues

**Database connection fails**
- Check database is running
- Verify connection credentials
- Check network connectivity

**Module not found**
- Clear node_modules and reinstall
- Check import paths
- Verify tsconfig paths

**Build errors**
- Run `npm run build` to see TypeScript errors
- Check for circular dependencies
- Verify all imports are correct

**Redis connection fails**
- Ensure Redis server is running
- Check Redis configuration
- Verify network connectivity

## Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [TypeORM Documentation](https://typeorm.io/)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Zustand Documentation](https://docs.pmnd.rs/zustand/)
- [React Query Documentation](https://tanstack.com/query/latest)

## Contact

For questions or issues, please create an issue in the repository or contact the development team.
