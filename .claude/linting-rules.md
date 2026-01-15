# ESLint & Prettier Enforcement Rules for AI Agents

## 🚨 CRITICAL: ALL AI-generated code MUST follow these rules

When generating, modifying, or reviewing code, AI agents MUST strictly adhere to these linting and formatting rules. Non-compliance will result in build failures and rejected code.

---

## ⚠️ Mandatory Pre-Code Generation Checklist

Before writing ANY code, AI agents MUST:

1. ✅ Read and understand the ESLint configuration
2. ✅ Read and understand the Prettier configuration
3. ✅ Follow TypeScript strict mode rules
4. ✅ Use proper imports and module organization
5. ✅ Run linting validation mentally before outputting code
6. ✅ Ensure code passes all ESLint rules
7. ✅ Format code according to Prettier rules

---

## 📋 ESLint Configuration

### Backend (.eslintrc.js)

```javascript
{
  parser: '@typescript-eslint/parser',
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
  ],
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',        // ❌ NEVER use 'any'
    '@typescript-eslint/no-unused-vars': ['error', {       // ❌ No unused vars
      argsIgnorePattern: '^_'                              // ✅ Prefix with _ if intentionally unused
    }],
    '@typescript-eslint/interface-name-prefix': 'off',     // ✅ No 'I' prefix required
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
  }
}
```

### Frontend (.eslintrc.cjs)

```javascript
{
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
    'plugin:prettier/recommended',
  ],
  rules: {
    'react-refresh/only-export-components': 'warn',        // ⚠️ Export components properly
    '@typescript-eslint/no-explicit-any': 'error',         // ❌ NEVER use 'any'
    '@typescript-eslint/no-unused-vars': ['error', {       // ❌ No unused vars
      argsIgnorePattern: '^_'
    }],
    'react-hooks/exhaustive-deps': 'warn',                 // ⚠️ Include all dependencies
  }
}
```

---

## 🎨 Prettier Configuration

ALL code MUST be formatted with these settings:

```json
{
  "singleQuote": true,           // ✅ Use single quotes
  "trailingComma": "all",        // ✅ Always add trailing commas
  "semi": true,                  // ✅ Always use semicolons
  "printWidth": 100,             // ✅ Max 100 characters per line
  "tabWidth": 2,                 // ✅ 2 spaces for indentation
  "useTabs": false,              // ✅ Spaces, not tabs
  "arrowParens": "always",       // ✅ Always use parens in arrow functions
  "endOfLine": "lf"              // ✅ Unix line endings (LF)
}
```

---

## 🚫 CRITICAL VIOLATIONS - Never Do These

### 1. ❌ NEVER Use 'any' Type

**❌ BAD:**
```typescript
function processData(data: any) {
  return data.value;
}

const items: any[] = [];
```

**✅ GOOD:**
```typescript
function processData(data: unknown) {
  if (isValidData(data)) {
    return data.value;
  }
}

const items: string[] = [];
// or
const items: Array<TransactionDto> = [];
```

### 2. ❌ NEVER Leave Unused Variables

**❌ BAD:**
```typescript
function calculate(a: number, b: number, c: number) {
  return a + b; // 'c' is unused - ERROR!
}

import { UserService } from './user.service'; // unused - ERROR!
```

**✅ GOOD:**
```typescript
function calculate(a: number, b: number, _c: number) {
  return a + b; // _c prefix indicates intentionally unused
}

// Only import what you use
import { UserService } from './user.service';
const service = new UserService();
```

### 3. ❌ NEVER Use Double Quotes

**❌ BAD:**
```typescript
const name = "John Doe";
import { Component } from "react";
```

**✅ GOOD:**
```typescript
const name = 'John Doe';
import { Component } from 'react';
```

### 4. ❌ NEVER Omit Semicolons

**❌ BAD:**
```typescript
const user = { name: 'John' }
const total = 100
return result
```

**✅ GOOD:**
```typescript
const user = { name: 'John' };
const total = 100;
return result;
```

### 5. ❌ NEVER Omit Trailing Commas

**❌ BAD:**
```typescript
const config = {
  name: 'App',
  version: '1.0.0'  // Missing trailing comma
};

const items = [
  'item1',
  'item2'  // Missing trailing comma
];
```

**✅ GOOD:**
```typescript
const config = {
  name: 'App',
  version: '1.0.0',  // ✅ Trailing comma
};

const items = [
  'item1',
  'item2',  // ✅ Trailing comma
];
```

### 6. ❌ NEVER Exceed 100 Characters Per Line

**❌ BAD:**
```typescript
const longMessage = 'This is a very long message that exceeds the maximum line width of 100 characters and should be broken into multiple lines';
```

**✅ GOOD:**
```typescript
const longMessage =
  'This is a very long message that exceeds the maximum line width ' +
  'of 100 characters and should be broken into multiple lines';

// Or use template literals
const longMessage = `
  This is a very long message that exceeds the maximum line width
  of 100 characters and should be broken into multiple lines
`;
```

### 7. ❌ NEVER Omit Arrow Function Parentheses

**❌ BAD:**
```typescript
const double = x => x * 2;
items.map(item => item.name);
```

**✅ GOOD:**
```typescript
const double = (x) => x * 2;
items.map((item) => item.name);
```

---

## ✅ Required Code Patterns

### Import Organization

**ALWAYS organize imports in this order:**

```typescript
// 1. External dependencies (third-party packages)
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

// 2. Internal absolute imports (using path aliases)
import { User } from '@database/entities';
import { JwtService } from '@common/services';
import { ConfigService } from '@config';

// 3. Relative imports (from current directory)
import { CreateUserDto } from './dto/create-user.dto';
import { UserMapper } from './user.mapper';
```

### TypeScript Strict Mode

**ALWAYS use proper types:**

```typescript
// ✅ GOOD - Explicit types
interface CreateTransactionDto {
  amount: number;
  categoryId: string;
  description: string;
  date: Date;
}

function createTransaction(dto: CreateTransactionDto): Promise<Transaction> {
  // implementation
}

// ✅ GOOD - Type inference is OK when clear
const userId = '123'; // inferred as string
const count = 42;     // inferred as number
```

### React Hooks Dependencies

**ALWAYS include all dependencies:**

```typescript
// ❌ BAD - Missing userId dependency
useEffect(() => {
  fetchUserData(userId);
}, []);

// ✅ GOOD - All dependencies included
useEffect(() => {
  fetchUserData(userId);
}, [userId]);

// ✅ GOOD - Disable warning only if intentional
useEffect(() => {
  fetchUserData(userId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []); // Runs only on mount
```

### Component Exports

**React components MUST be exported properly:**

```typescript
// ❌ BAD - Default export with other exports
export default function MyComponent() {}
export const helperFunction = () => {};

// ✅ GOOD - Named export
export function MyComponent() {
  return <div>Content</div>;
}

// ✅ GOOD - Or default export alone
function MyComponent() {
  return <div>Content</div>;
}
export default MyComponent;
```

---

## 🔍 Code Review Checklist for AI

Before submitting any code, verify:

### TypeScript
- [ ] No `any` types used
- [ ] All variables have explicit or inferred types
- [ ] No unused variables or imports
- [ ] Interfaces properly defined
- [ ] Enums used for constants
- [ ] Generic types used where appropriate

### Formatting
- [ ] Single quotes used consistently
- [ ] Semicolons present on all statements
- [ ] Trailing commas on multi-line objects/arrays
- [ ] 2-space indentation (no tabs)
- [ ] Lines under 100 characters
- [ ] Arrow functions use parentheses
- [ ] Unix line endings (LF)

### Imports
- [ ] Organized in correct order (external, internal, relative)
- [ ] No unused imports
- [ ] Path aliases used for internal imports
- [ ] Grouped logically

### React-Specific
- [ ] useEffect dependencies complete
- [ ] Components exported properly
- [ ] Hooks rules followed
- [ ] No inline function definitions in JSX (for performance)

### NestJS-Specific
- [ ] Decorators properly applied
- [ ] Dependency injection used
- [ ] DTOs have validation decorators
- [ ] Services are @Injectable()
- [ ] Controllers use proper HTTP decorators

---

## 🛠️ Running Linters

### Backend Linting

```bash
# Check for linting errors
cd backend
npm run lint

# Auto-fix linting errors
npm run lint:fix

# Format code with Prettier
npm run format
```

### Frontend Linting

```bash
# Check for linting errors
cd frontend
npm run lint

# Auto-fix linting errors
npm run lint:fix

# Format code with Prettier
npm run format
```

---

## 🤖 AI Agent Code Generation Protocol

### Step 1: Pre-Generation Analysis
Before writing code, AI MUST:
1. Identify the module (backend/frontend)
2. Review applicable ESLint rules
3. Check existing code patterns in the module
4. Plan code structure following conventions

### Step 2: Code Generation
While writing code, AI MUST:
1. Use single quotes for strings
2. Add semicolons to all statements
3. Include trailing commas
4. Keep lines under 100 characters
5. Use proper TypeScript types (no `any`)
6. Follow import organization rules
7. Add proper spacing and formatting

### Step 3: Post-Generation Validation
After writing code, AI MUST:
1. Review for ESLint violations
2. Check for Prettier formatting
3. Verify TypeScript types
4. Ensure no unused variables
5. Confirm all imports are used
6. Validate React hooks dependencies

### Step 4: Documentation
AI MUST include:
1. JSDoc comments for complex functions
2. Inline comments for complex logic
3. Type definitions for all interfaces
4. Examples in documentation

---

## 📚 Common Patterns

### Backend Service Pattern

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '@database/entities';
import { CreateUserDto, UpdateUserDto } from './dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async create(dto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create(dto);
    return this.userRepository.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    await this.findOne(id); // Validates existence
    await this.userRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);
  }
}
```

### Frontend Component Pattern

```typescript
import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { api } from '@/services/api';
import { User } from '@/types';

interface UserListProps {
  departmentId?: string;
  onUserSelect?: (user: User) => void;
}

export function UserList({ departmentId, onUserSelect }: UserListProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: users, isLoading } = useQuery({
    queryKey: ['users', departmentId],
    queryFn: () => api.users.getAll({ departmentId }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.users.delete(id),
    onSuccess: () => {
      // Handle success
    },
  });

  useEffect(() => {
    if (users && users.length > 0) {
      setSelectedId(users[0].id);
    }
  }, [users]);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-4">
      {users?.map((user) => (
        <div key={user.id} className="border p-4 rounded">
          <h3 className="text-lg font-semibold">{user.name}</h3>
          <Button onClick={() => onUserSelect?.(user)}>Select</Button>
        </div>
      ))}
    </div>
  );
}
```

---

## 🚨 Enforcement

### Build Process
All code MUST pass linting before:
- Committing to repository
- Creating pull requests
- Deploying to any environment
- Merging to main branch

### CI/CD Pipeline
Automated checks will:
- Run ESLint on all changed files
- Run Prettier format check
- Run TypeScript compiler
- Fail the build if any violations found

### Code Review
All pull requests will be reviewed for:
- ESLint compliance
- Prettier formatting
- TypeScript best practices
- Code organization
- Import structure

---

## 📝 Quick Reference

### Most Common Issues

| Issue | Fix |
|-------|-----|
| Using `any` | Replace with proper type or `unknown` |
| Unused variable | Remove or prefix with `_` |
| Missing semicolon | Add `;` at end of statement |
| Double quotes | Change to single quotes `'` |
| No trailing comma | Add comma after last item |
| Line too long | Break into multiple lines |
| Missing parens | Add `()` around arrow function param |
| Wrong import order | Reorder: external → internal → relative |
| Unused import | Remove the import |
| Missing React dep | Add to useEffect dependency array |

---

## 🎯 Summary for AI Agents

**ALWAYS:**
- ✅ Use single quotes
- ✅ Add semicolons
- ✅ Include trailing commas
- ✅ Use proper TypeScript types
- ✅ Remove unused code
- ✅ Organize imports correctly
- ✅ Keep lines under 100 chars
- ✅ Use parentheses in arrow functions
- ✅ Format with Prettier rules

**NEVER:**
- ❌ Use `any` type
- ❌ Leave unused variables
- ❌ Use double quotes
- ❌ Omit semicolons
- ❌ Exceed 100 character lines
- ❌ Forget trailing commas
- ❌ Ignore ESLint warnings

---

**Non-compliance with these rules will result in build failures and rejected code.**

All AI agents MUST internalize and follow these rules when generating, modifying, or reviewing code for this project.
