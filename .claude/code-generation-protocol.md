# AI Code Generation Protocol

## 🎯 Purpose

This document defines the mandatory protocol that ALL AI agents must follow when generating, modifying, or reviewing code in this project.

---

## 🚨 CRITICAL POLICIES (READ FIRST)

### 1. Mandatory Code Compliance

**EVERY AI agent MUST follow this protocol EXACTLY. No exceptions.**

Violations will result in:
- ❌ Build failures
- ❌ Failed linting checks
- ❌ Rejected pull requests
- ❌ Wasted development time

### 2. 🚫 MINIMAL FILE CREATION & CONTENT

- ❌ DO NOT create new `.md` files without user permission
- ✅ UPDATE existing files instead
- ✅ Keep additions minimal and necessary only
- ❌ DO NOT add excessive examples, explanations, or sections
- ✅ Be concise - add only what's required

---

## 📋 Code Generation Protocol

### Phase 1: Pre-Generation (REQUIRED)

**Before writing ANY code**, AI agents MUST complete these steps:

#### Step 1.1: Read Configuration
```bash
✅ Read: .claude/linting-rules.md (MANDATORY)
✅ Read: .claude/rules.md (project standards)
✅ Read: .eslintrc.js or .eslintrc.cjs (module-specific)
✅ Read: .prettierrc (formatting rules)
✅ Read: tsconfig.json (TypeScript config)
```

#### Step 1.2: Analyze Context
```bash
✅ Identify target module (backend/frontend)
✅ Review existing code patterns in the module
✅ Check similar files for consistency
✅ Verify import patterns
✅ Note naming conventions used
```

#### Step 1.3: Plan Code Structure
```bash
✅ Design type-safe interfaces (no 'any')
✅ Plan import organization
✅ Consider error handling
✅ Plan proper naming
✅ Design with linting rules in mind
```

---

### Phase 2: Code Generation (MANDATORY RULES)

While generating code, AI agents MUST follow:

#### Rule 2.1: TypeScript Strictness
```typescript
// ❌ NEVER DO THIS
function process(data: any) {
  const result: any = data.value;
  return result;
}

// ✅ ALWAYS DO THIS
interface ProcessData {
  value: string;
}

function process(data: ProcessData): string {
  const result: string = data.value;
  return result;
}
```

#### Rule 2.2: No Unused Code
```typescript
// ❌ NEVER DO THIS
import { UserService } from './user.service'; // unused
import { Logger } from '@nestjs/common';      // unused

function calculate(a: number, b: number, c: number) {
  return a + b; // 'c' unused
}

// ✅ ALWAYS DO THIS
import { Logger } from '@nestjs/common';

function calculate(a: number, b: number): number {
  return a + b;
}
// If 'c' needed for API compatibility:
function calculate(a: number, b: number, _c: number): number {
  return a + b; // _c intentionally unused
}
```

#### Rule 2.3: Formatting Rules
```typescript
// ❌ NEVER DO THIS
const user = { name: "John", age: 30 }  // double quotes, no semicolon
const items = [
  "item1",
  "item2"  // missing trailing comma
]
const longLine = "This is a very long line that exceeds 100 characters and should be broken into multiple lines but isn't"

// ✅ ALWAYS DO THIS
const user = { name: 'John', age: 30 };  // single quotes, semicolon
const items = [
  'item1',
  'item2',  // trailing comma
];
const longLine =
  'This is a very long line that exceeds 100 characters ' +
  'and is properly broken into multiple lines';
```

#### Rule 2.4: Import Organization
```typescript
// ❌ NEVER DO THIS
import { CreateUserDto } from './dto/create-user.dto';
import { Injectable } from '@nestjs/common';
import { User } from '@database/entities';
import { Repository } from 'typeorm';

// ✅ ALWAYS DO THIS
// 1. External dependencies
import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';

// 2. Internal absolute imports
import { User } from '@database/entities';

// 3. Relative imports
import { CreateUserDto } from './dto/create-user.dto';
```

#### Rule 2.5: React Hooks Dependencies
```typescript
// ❌ NEVER DO THIS
useEffect(() => {
  fetchData(userId, filters);
}, []); // Missing dependencies

// ✅ ALWAYS DO THIS
useEffect(() => {
  fetchData(userId, filters);
}, [userId, filters]); // All dependencies included

// ✅ INTENTIONAL OMISSION (with comment)
useEffect(() => {
  // Only run on mount
  initializeApp();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, []);
```

---

### Phase 3: Post-Generation Validation (REQUIRED)

After generating code, AI agents MUST verify:

#### Checklist 3.1: ESLint Compliance
```bash
✅ No 'any' types used
✅ No unused variables or imports
✅ All variables properly typed
✅ Function return types defined
✅ No ESLint warnings or errors
```

#### Checklist 3.2: Prettier Compliance
```bash
✅ Single quotes used throughout
✅ Semicolons on all statements
✅ Trailing commas in multi-line structures
✅ 2-space indentation (no tabs)
✅ Lines under 100 characters
✅ Arrow functions use parentheses
✅ Proper spacing and newlines
```

#### Checklist 3.3: TypeScript Compliance
```bash
✅ Strict mode rules followed
✅ No implicit 'any' types
✅ Interfaces properly defined
✅ Enums used for constants
✅ Generic types where appropriate
✅ Proper null/undefined handling
```

#### Checklist 3.4: Project Standards
```bash
✅ Follows existing patterns
✅ Consistent with module conventions
✅ Proper file naming (kebab-case)
✅ Proper class/function naming
✅ Documentation added where needed
✅ Error handling implemented
```

---

### Phase 4: Documentation (REQUIRED)

AI agents MUST include:

#### Documentation 4.1: Code Comments
```typescript
/**
 * Processes user transaction data and calculates totals
 * @param transactions - Array of transaction records
 * @param userId - User ID for filtering
 * @returns Calculated totals with category breakdown
 * @throws {NotFoundException} If user not found
 */
async function processTransactions(
  transactions: Transaction[],
  userId: string,
): Promise<TransactionTotals> {
  // Validate user exists
  await this.validateUser(userId);

  // Calculate totals by category
  const totals = transactions.reduce((acc, tx) => {
    // Group by category for analysis
    if (!acc[tx.categoryId]) {
      acc[tx.categoryId] = 0;
    }
    acc[tx.categoryId] += tx.amount;
    return acc;
  }, {} as Record<string, number>);

  return { totals, userId };
}
```

#### Documentation 4.2: Explain Complex Logic
```typescript
// Good: Explains WHY, not WHAT
// Use greedy algorithm to minimize number of transactions
// This reduces group settlement from O(n²) to O(n log n)
const optimizedSettlements = calculateOptimalSettlements(balances);

// Not needed: Code is self-explanatory
// Bad: const sum = a + b; // Add a and b
```

---

## 🔍 Validation Commands

Before submitting code, AI agents should mentally verify these commands would pass:

### Backend Validation
```bash
cd backend

# TypeScript compilation
npm run build
# Expected: ✓ Compilation successful

# Linting
npm run lint
# Expected: ✓ No ESLint errors

# Formatting check
npm run format:check
# Expected: ✓ All files formatted correctly
```

### Frontend Validation
```bash
cd frontend

# TypeScript compilation
npm run build
# Expected: ✓ Build successful

# Linting
npm run lint
# Expected: ✓ No ESLint errors

# Formatting check
npm run format:check
# Expected: ✓ All files formatted correctly
```

---

## 🚫 Common Violations and Fixes

### Violation 1: Using 'any' Type
```typescript
// ❌ VIOLATION
function getData(id: any): any {
  return database.find(id);
}

// ✅ FIX
function getData(id: string): Promise<User> {
  return database.find(id);
}
```

### Violation 2: Unused Variables
```typescript
// ❌ VIOLATION
import { Logger } from '@nestjs/common';
const x = 10;

// ✅ FIX - Remove unused
// Logger removed if not used
// x removed if not used
```

### Violation 3: Wrong Quote Style
```typescript
// ❌ VIOLATION
const name = "John";
import { User } from "@database/entities";

// ✅ FIX
const name = 'John';
import { User } from '@database/entities';
```

### Violation 4: Missing Semicolons
```typescript
// ❌ VIOLATION
const user = { name: 'John' }
return user

// ✅ FIX
const user = { name: 'John' };
return user;
```

### Violation 5: Missing Trailing Commas
```typescript
// ❌ VIOLATION
const config = {
  name: 'App',
  version: '1.0'
};

// ✅ FIX
const config = {
  name: 'App',
  version: '1.0',
};
```

### Violation 6: Line Length
```typescript
// ❌ VIOLATION
const message = 'This is a very long error message that exceeds the maximum line width of 100 characters and needs to be broken up';

// ✅ FIX
const message =
  'This is a very long error message that exceeds the maximum ' +
  'line width of 100 characters and needs to be broken up';
```

### Violation 7: Missing Hook Dependencies
```typescript
// ❌ VIOLATION
useEffect(() => {
  loadData(userId);
}, []);

// ✅ FIX
useEffect(() => {
  loadData(userId);
}, [userId]);
```

---

## 📊 Quality Gates

Code MUST pass all these gates:

### Gate 1: Compilation
```bash
✓ TypeScript compiles without errors
✓ No type errors
✓ All imports resolve
```

### Gate 2: Linting
```bash
✓ ESLint passes with 0 errors
✓ ESLint passes with 0 warnings
✓ All rules satisfied
```

### Gate 3: Formatting
```bash
✓ Prettier check passes
✓ All files properly formatted
✓ Consistent style throughout
```

### Gate 4: Standards
```bash
✓ Follows project conventions
✓ Matches existing patterns
✓ Proper documentation included (in existing files)
✓ Tests written (where applicable)
✓ No unnecessary new files created
✓ Existing files updated instead of creating new ones
```

---

## 🎯 Quick Reference for AI

### ALWAYS Do:
- ✅ Use single quotes `'`
- ✅ Add semicolons `;`
- ✅ Include trailing commas `,`
- ✅ Define proper types
- ✅ Remove unused code
- ✅ Organize imports correctly
- ✅ Keep lines under 100 chars
- ✅ Use parentheses in arrow functions `(x) =>`
- ✅ Add all hook dependencies

### NEVER Do:
- ❌ Use `any` type
- ❌ Leave unused variables
- ❌ Use double quotes `"`
- ❌ Omit semicolons
- ❌ Exceed 100 characters
- ❌ Forget trailing commas
- ❌ Wrong import order
- ❌ Omit arrow function parens

---

## 🔄 Continuous Improvement

This protocol is enforced through:

1. **AI Training**: All agents trained on these rules
2. **Automated Checks**: CI/CD pipeline enforces rules
3. **Code Review**: Human review verifies compliance
4. **Documentation**: Rules clearly documented
5. **Examples**: Good and bad examples provided

---

## 📞 Support

If unsure about any rule:
1. Check [linting-rules.md](./.claude/linting-rules.md)
2. Check [rules.md](./.claude/rules.md)
3. Review existing code in the module
4. Follow the stricter interpretation
5. Ask for clarification if needed

---

## ✅ Protocol Compliance Statement

By generating code in this project, AI agents confirm:

- ✓ I have read and understand the linting rules
- ✓ I have followed the code generation protocol
- ✓ I have validated my code against all requirements
- ✓ My code passes all quality gates
- ✓ My code follows project conventions
- ✓ My code is production-ready

---

**This protocol is mandatory. No exceptions. No deviations.**

All AI agents must internalize and follow this protocol for every code generation task.
