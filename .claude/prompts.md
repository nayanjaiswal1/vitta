# Claude Code Prompts Library

## 🚨 CRITICAL: All Prompts Must Include Linting Compliance

**EVERY prompt in this library includes mandatory linting requirements.**

When using any prompt, the AI agent MUST:
1. ✅ Follow ESLint rules from [linting-rules.md](./.claude/linting-rules.md)
2. ✅ Format code with Prettier rules
3. ✅ Use TypeScript strict mode (no `any`)
4. ✅ Remove unused variables/imports
5. ✅ Organize imports correctly
6. ✅ Verify code passes linting before submitting

---

## Project-Specific Prompts

This document contains useful prompts for common development tasks in the Financial Management System.

**All generated code must pass ESLint and Prettier checks.**

## Module Development

### Create New Feature Module

```
Create a new module for [FEATURE_NAME] with the following requirements:

**Functionality:**
- [List key features]
- [Data models needed]
- [Relationships with other modules]

**Technical Requirements:**
- Follow NestJS best practices
- Use TypeORM for database operations
- Implement proper validation with class-validator
- Add Swagger documentation
- Include authentication/authorization
- Write unit tests for services

**Database Schema:**
- [Define entities and fields]
- [Define relationships]
- [Define indexes]

Please create:
1. Entity definition
2. DTOs (Create, Update, Query)
3. Service with CRUD operations
4. Controller with REST endpoints
5. Module configuration
6. Basic unit tests
```

### Add New Endpoint

```
Add a new endpoint to the [MODULE_NAME] controller:

**Endpoint Details:**
- Method: [GET/POST/PUT/DELETE]
- Path: /api/[path]
- Description: [What it does]

**Request:**
```typescript
{
  // Request body/params schema
}
```

**Response:**
```typescript
{
  // Response schema
}
```

**Business Logic:**
- [Step 1]
- [Step 2]
- [Error cases to handle]

**Security:**
- Requires authentication: [yes/no]
- Required roles: [roles]
- Rate limit: [requests/minute]

Please include:
- DTO validation
- Error handling
- Swagger documentation
- Service method
- Controller endpoint
- Unit tests
```

## Database Operations

### Create Migration

```
Create a database migration to:

**Changes:**
1. [Add/modify/remove table/column]
2. [Add indexes]
3. [Add constraints]

**Schema Details:**
- Table: [table_name]
- Changes: [detailed changes]

**Data Migration:**
- [Any data transformation needed]

Please create:
- Migration file with timestamp
- Up method with changes
- Down method to revert
- Handle existing data properly
```

### Query Optimization

```
Optimize the following query for better performance:

```typescript
[Current query code]
```

**Current Issues:**
- [Performance problems]
- [N+1 queries]
- [Missing indexes]

**Requirements:**
- Reduce query time
- Minimize database calls
- Maintain data integrity
- Keep results consistent

Please provide:
- Optimized query code
- Index suggestions
- Explanation of improvements
- Performance comparison
```

## Frontend Development

### Create New Component

```
Create a React component for [COMPONENT_NAME]:

**Purpose:**
[What the component does]

**Props Interface:**
```typescript
interface Props {
  // Define props
}
```

**Features:**
- [Feature 1]
- [Feature 2]
- [State management needs]

**Styling:**
- Use TailwindCSS
- Follow design system
- Responsive design
- Accessibility (ARIA labels)

**API Integration:**
- [API endpoints to call]
- [Data to fetch/mutate]
- [Loading/error states]

Please include:
- Component implementation
- TypeScript types
- React Query hooks
- Error handling
- Loading states
- Responsive design
```

### Add New Page/Route

```
Create a new page for [PAGE_NAME]:

**Route:**
- Path: /[path]
- Protected: [yes/no]
- Required role: [role]

**Layout:**
[Describe layout structure]

**Components:**
- [Component 1]
- [Component 2]

**Data:**
- [Data to fetch]
- [State management]

**Features:**
- [Feature list]

Please create:
- Page component
- Route configuration
- Required sub-components
- API integration
- Loading/error states
```

## AI Integration

### Add AI Feature

```
Implement an AI-powered feature for [FEATURE_NAME]:

**Functionality:**
[Describe what the AI should do]

**Input:**
```typescript
{
  // Input data structure
}
```

**Output:**
```typescript
{
  // Expected output structure
}
```

**Prompt Design:**
- System message: [AI behavior/role]
- User message: [Template with variables]
- Temperature: [0-1]
- Max tokens: [number]

**Error Handling:**
- Rate limit handling
- API timeout handling
- Fallback behavior
- Error messages

Please include:
- Service method
- Prompt engineering
- Response parsing
- Error handling
- Token usage tracking
- Caching strategy
```

## Testing

### Write Unit Tests

```
Write comprehensive unit tests for:

**Module:** [module name]
**File:** [file path]

**Functions to Test:**
1. [function1] - [description]
2. [function2] - [description]

**Test Cases:**
- Happy path scenarios
- Edge cases
- Error scenarios
- Validation failures
- Authorization checks

**Mocking:**
- Mock repositories
- Mock external services
- Mock dependencies

Please provide:
- Test setup (beforeEach)
- Test cases with descriptions
- Proper assertions
- >80% code coverage
- Mock implementations
```

### Write E2E Tests

```
Write end-to-end tests for the [FEATURE_NAME] user flow:

**User Journey:**
1. [Step 1]
2. [Step 2]
3. [Step 3]

**Test Scenarios:**
- Successful flow
- Error handling
- Validation errors
- Authentication required
- Authorization checks

**Data Setup:**
- [Test data needed]
- [Database state]

Please include:
- Test setup and teardown
- API request/response testing
- Database state verification
- Error scenario testing
- Cleanup after tests
```

## Refactoring

### Modernize Code

```
Refactor the following code to modern standards:

```typescript
[Current code]
```

**Issues:**
- [Code smell 1]
- [Code smell 2]
- [Performance issues]

**Requirements:**
- Follow TypeScript best practices
- Improve type safety
- Better error handling
- More readable code
- Better performance

**Constraints:**
- Maintain backward compatibility
- Keep existing tests passing
- No breaking changes to API

Please provide:
- Refactored code
- Explanation of changes
- Migration guide if needed
- Updated tests
```

### Extract Reusable Code

```
Extract reusable utilities from:

**Source:** [file/module path]

**Code Patterns to Extract:**
1. [Pattern 1 - description]
2. [Pattern 2 - description]

**Requirements:**
- Create utility functions/classes
- Proper TypeScript types
- Comprehensive documentation
- Unit tests for utilities
- Update calling code

Please create:
- Utility file(s)
- Type definitions
- JSDoc documentation
- Unit tests
- Usage examples
```

## Documentation

### Generate API Documentation

```
Generate comprehensive API documentation for:

**Module:** [module name]
**Controller:** [controller name]

**For Each Endpoint:**
- HTTP method and path
- Description
- Request parameters
- Request body schema
- Response schema
- Error responses
- Example requests/responses
- Authentication requirements
- Rate limiting

Please provide:
- Swagger/OpenAPI annotations
- README section
- Postman collection
- Example curl commands
```

### Document Complex Logic

```
Document the following complex logic:

```typescript
[Code to document]
```

**Documentation Should Include:**
- High-level overview
- Step-by-step explanation
- Edge cases handled
- Performance considerations
- Related functions/modules
- Example usage

**Format:**
- JSDoc comments
- Inline comments for complex parts
- Examples in comments
- Link to related documentation
```

## Security

### Security Audit

```
Perform a security audit on:

**Module:** [module name]
**Focus Areas:**
- Input validation
- SQL injection risks
- XSS vulnerabilities
- Authentication/Authorization
- Data exposure
- Rate limiting
- CSRF protection

Please provide:
- List of vulnerabilities found
- Severity ratings (Critical/High/Medium/Low)
- Specific code locations
- Recommended fixes
- Code examples for fixes
- Testing recommendations
```

### Add Security Feature

```
Add security feature: [FEATURE_NAME]

**Type:** [Authentication/Authorization/Encryption/etc]

**Requirements:**
- [Requirement 1]
- [Requirement 2]

**Integration Points:**
- [Where it applies]
- [What it protects]

**Configuration:**
- [Environment variables]
- [Settings]

Please implement:
- Security middleware/guard
- Configuration
- Error handling
- Tests
- Documentation
```

## Performance

### Performance Analysis

```
Analyze performance of:

**Module:** [module name]
**Endpoint:** [endpoint or function]

**Current Issues:**
- [Issue 1]
- [Metrics showing problem]

**Analysis Needed:**
- Query performance
- Response time
- Memory usage
- Database operations
- N+1 query detection
- Cache utilization

Please provide:
- Performance bottlenecks identified
- Metrics and measurements
- Optimization recommendations
- Code changes needed
- Expected improvements
```

### Add Caching

```
Implement caching for:

**Feature:** [feature name]
**Data to Cache:** [what should be cached]

**Requirements:**
- Cache strategy: [Redis/in-memory]
- Cache duration: [TTL]
- Cache invalidation: [when to clear]
- Cache key pattern: [naming]

**Edge Cases:**
- Stale data handling
- Cache miss handling
- Cache warmup strategy

Please implement:
- Cache service/middleware
- Cache key generation
- Invalidation logic
- Error handling
- Cache monitoring
```

## Deployment

### Pre-deployment Check

```
Perform pre-deployment checks for:

**Environment:** [staging/production]
**Changes:** [brief description]

**Checklist:**
- [ ] All tests passing
- [ ] No TypeScript errors
- [ ] Database migrations ready
- [ ] Environment variables documented
- [ ] Security review completed
- [ ] Performance testing done
- [ ] Documentation updated
- [ ] Rollback plan prepared

Please verify:
- All items in checklist
- List any blocking issues
- Provide deployment steps
- Document rollback procedure
```

## Quick Tasks

### Fix TypeScript Errors

```
Fix all TypeScript errors in: [file/directory path]

Please:
- Identify all type errors
- Fix with proper types (no 'any')
- Maintain type safety
- Keep code working
- Run build to verify
```

### Add Logging

```
Add comprehensive logging to: [module/function]

**Log Levels:**
- Error: [what to log]
- Warn: [what to log]
- Info: [what to log]
- Debug: [what to log]

**Context to Include:**
- User ID
- Request ID
- Relevant data
- Error stack traces

Please add logging with proper context and levels.
```

### Update Dependencies

```
Update project dependencies:

**Scope:** [all/specific packages]
**Packages:** [if specific]

**Requirements:**
- Check for breaking changes
- Update code if needed
- Run all tests
- Update documentation
- Note version changes

Please provide:
- Updated package.json
- Code changes needed
- Migration notes
- Test results
```

## Custom Prompts

Add your own project-specific prompts here:

### [Your Custom Task]

```
[Your prompt template]
```

---

## Tips for Effective Prompts

1. **Be Specific:** Include exact requirements and constraints
2. **Provide Context:** Share relevant code and background
3. **Set Expectations:** List what should be included
4. **Include Examples:** Show desired format/structure
5. **Mention Standards:** Reference coding standards and patterns
6. **Define Success:** Specify what "done" looks like

## Prompt Variables

Use these placeholders in prompts:

- `[FEATURE_NAME]` - Name of feature/module
- `[MODULE_NAME]` - Existing module name
- `[COMPONENT_NAME]` - React component name
- `[FILE_PATH]` - Path to file
- `[DESCRIPTION]` - Detailed description
- `[REQUIREMENTS]` - List of requirements
- `[CODE]` - Code block to work with
