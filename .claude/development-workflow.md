# Development Workflow Best Practices

## 🎯 Complete Development Process

This document outlines the complete development workflow that all developers (human and AI) must follow for high-quality code delivery.

---

## 📋 Pre-Development Checklist

Before starting ANY development task:

### 1. Environment Setup
```bash
✅ Node.js v18+ installed
✅ Docker Desktop running
✅ PostgreSQL and Redis containers running
✅ Dependencies installed (npm install)
✅ Environment variables configured (.env files)
✅ Git repository up to date
```

### 2. Code Quality Tools
```bash
✅ ESLint installed and configured
✅ Prettier installed and configured
✅ TypeScript compiler working
✅ Git hooks configured (optional but recommended)
```

### 3. Understanding Requirements
```bash
✅ Task requirements clearly defined
✅ Acceptance criteria understood
✅ Dependencies identified
✅ Breaking changes considered
✅ Testing strategy planned
```

---

## 🔄 Development Workflow

### Step 1: Branch Creation

```bash
# Create feature branch from main
git checkout main
git pull origin main
git checkout -b feature/your-feature-name

# or for bug fixes
git checkout -b fix/bug-description

# or for hotfixes
git checkout -b hotfix/critical-issue
```

**Branch Naming Convention:**
- `feature/` - New features
- `fix/` - Bug fixes
- `hotfix/` - Critical production fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation changes
- `test/` - Test additions/changes

### Step 2: Development

#### 2.1 Read Documentation
```bash
# Required reading before coding
✅ .claude/linting-rules.md (MANDATORY)
✅ .claude/rules.md (project standards)
✅ .claude/code-generation-protocol.md (AI protocol)
✅ docs/Development-Guide.md (project workflow)
```

#### 2.2 Write Code Following Standards

**Backend Development:**
```bash
cd backend

# Create module structure
src/modules/feature-name/
├── dto/
│   ├── create-feature.dto.ts
│   └── update-feature.dto.ts
├── entities/
│   └── feature.entity.ts
├── feature.controller.ts
├── feature.service.ts
├── feature.module.ts
└── feature.spec.ts

# Follow patterns from existing modules
# Ensure ESLint compliance
# Add proper TypeScript types
# Write tests
```

**Frontend Development:**
```bash
cd frontend

# Create feature structure
src/features/feature-name/
├── components/
│   └── FeatureComponent.tsx
├── hooks/
│   └── useFeatureHook.ts
├── pages/
│   └── FeaturePage.tsx
└── api/
    └── feature-api.ts

# Follow React best practices
# Ensure ESLint compliance
# Add proper TypeScript types
# Write tests
```

#### 2.3 Incremental Development
```bash
✅ Write small, focused commits
✅ Test frequently during development
✅ Run linting after each significant change
✅ Fix issues immediately, don't accumulate
✅ Keep code organized and clean
```

### Step 3: Code Quality Checks

#### 3.1 Linting (MANDATORY)

**Backend:**
```bash
cd backend

# Check for linting errors
npm run lint

# Auto-fix linting errors
npm run lint:fix

# Verify no errors remain
npm run lint
```

**Frontend:**
```bash
cd frontend

# Check for linting errors
npm run lint

# Auto-fix linting errors
npm run lint:fix

# Verify no errors remain
npm run lint
```

#### 3.2 Formatting (MANDATORY)

**Backend:**
```bash
cd backend

# Check formatting
npm run format:check

# Auto-format files
npm run format

# Verify formatting
npm run format:check
```

**Frontend:**
```bash
cd frontend

# Check formatting
npm run format:check

# Auto-format files
npm run format

# Verify formatting
npm run format:check
```

#### 3.3 Type Checking (MANDATORY)

**Backend:**
```bash
cd backend

# Run TypeScript compiler
npm run build

# Expected output: ✓ Compilation successful
```

**Frontend:**
```bash
cd frontend

# Run TypeScript compiler
npm run build

# Expected output: ✓ Build successful
```

#### 3.4 Testing (MANDATORY)

**Backend:**
```bash
cd backend

# Run unit tests
npm test

# Run specific test file
npm test -- user.service.spec.ts

# Run with coverage
npm run test:cov

# Expected: All tests pass, >80% coverage
```

**Frontend:**
```bash
cd frontend

# Run unit tests
npm test

# Run with coverage
npm run test:cov

# Expected: All tests pass, >80% coverage
```

### Step 4: Commit Changes

#### 4.1 Review Changes
```bash
# See what files changed
git status

# Review specific changes
git diff

# Stage changes incrementally
git add src/modules/feature-name/
```

#### 4.2 Pre-Commit Checklist
```bash
✅ All linting errors fixed
✅ All formatting applied
✅ All tests passing
✅ No console.log statements
✅ No commented-out code
✅ No TODO comments (or tracked separately)
✅ Documentation updated
✅ Types properly defined
```

#### 4.3 Write Good Commit Message

**Commit Message Format:**
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Test additions/changes
- `chore`: Build process or auxiliary changes

**Examples:**
```bash
# Good commits
git commit -m "feat(auth): add JWT refresh token rotation"
git commit -m "fix(transactions): correct balance calculation for transfers"
git commit -m "docs(api): update authentication endpoint documentation"

# With body
git commit -m "feat(budgets): add real-time budget tracking

- Implement WebSocket connection for budget updates
- Add budget threshold notifications
- Update dashboard to show real-time data

Closes #123"
```

### Step 5: Push and Create Pull Request

#### 5.1 Push to Remote
```bash
# Push branch to remote
git push origin feature/your-feature-name

# If branch already exists
git push origin feature/your-feature-name --force-with-lease
```

#### 5.2 Create Pull Request

**PR Title Format:**
```
<type>: <clear description>

Examples:
feat: Add email integration for transaction import
fix: Resolve memory leak in WebSocket connections
refactor: Simplify transaction categorization logic
```

**PR Description Template:**
```markdown
## Description
Brief description of what this PR does

## Changes
- Change 1
- Change 2
- Change 3

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed
- [ ] All tests passing

## Checklist
- [ ] Code follows project guidelines
- [ ] ESLint passes
- [ ] Prettier formatting applied
- [ ] TypeScript compiles without errors
- [ ] Tests written and passing
- [ ] Documentation updated
- [ ] No breaking changes (or documented)
- [ ] Reviewed own code

## Screenshots (if applicable)
[Add screenshots for UI changes]

## Related Issues
Closes #123
Relates to #456
```

---

## 🔍 Code Review Process

### For Reviewers

**Review Checklist:**
```bash
✅ Code follows project standards
✅ ESLint rules satisfied
✅ Prettier formatting applied
✅ TypeScript types proper
✅ No 'any' types used
✅ Tests comprehensive
✅ Documentation clear
✅ No security vulnerabilities
✅ Performance considered
✅ Error handling proper
✅ Edge cases covered
```

**Review Focus Areas:**
1. **Correctness**: Does it solve the problem?
2. **Quality**: Is the code clean and maintainable?
3. **Standards**: Does it follow project conventions?
4. **Tests**: Are tests thorough?
5. **Documentation**: Is it well documented?
6. **Performance**: Are there performance concerns?
7. **Security**: Are there security issues?

### For Authors

**Responding to Feedback:**
```bash
✅ Address all comments
✅ Ask questions for clarification
✅ Make requested changes
✅ Update tests if needed
✅ Re-request review after changes
✅ Be open to suggestions
```

---

## 🚀 Deployment Process

### Pre-Deployment Checks

```bash
# 1. All tests passing
cd backend && npm test && cd ../frontend && npm test

# 2. Build succeeds
cd backend && npm run build && cd ../frontend && npm run build

# 3. Linting clean
cd backend && npm run lint && cd ../frontend && npm run lint

# 4. Formatting applied
cd backend && npm run format:check && cd ../frontend && npm run format:check

# 5. Database migrations ready (if any)
cd backend && npm run migration:show

# 6. Environment variables documented
# Check .env.example is updated

# 7. Breaking changes documented
# Check CHANGELOG.md or migration guide
```

### Deployment Steps

**Staging Deployment:**
```bash
# 1. Merge to develop branch
git checkout develop
git merge feature/your-feature-name

# 2. Push to staging
git push origin develop

# 3. Verify staging deployment
# Check CI/CD pipeline
# Test on staging environment

# 4. Monitor logs
# Check for errors
# Verify functionality
```

**Production Deployment:**
```bash
# 1. Create release PR
# develop → main

# 2. Get approval from team

# 3. Merge to main
git checkout main
git merge develop

# 4. Tag release
git tag -a v1.2.3 -m "Release version 1.2.3"
git push origin v1.2.3

# 5. Deploy to production
# Follow deployment guide

# 6. Monitor production
# Check logs
# Verify functionality
# Monitor error rates
```

---

## 🛠️ Troubleshooting Common Issues

### Issue 1: ESLint Errors

```bash
# Problem: ESLint shows errors
npm run lint

# Solution 1: Auto-fix
npm run lint:fix

# Solution 2: Check specific file
npx eslint src/path/to/file.ts

# Solution 3: Check configuration
cat .eslintrc.js
```

### Issue 2: TypeScript Errors

```bash
# Problem: TypeScript compilation fails
npm run build

# Solution 1: Check specific file
npx tsc --noEmit src/path/to/file.ts

# Solution 2: Check tsconfig
cat tsconfig.json

# Solution 3: Restart TS server (VS Code)
# Cmd+Shift+P → TypeScript: Restart TS Server
```

### Issue 3: Tests Failing

```bash
# Problem: Tests fail
npm test

# Solution 1: Run specific test
npm test -- user.service.spec.ts

# Solution 2: Run with verbose output
npm test -- --verbose

# Solution 3: Check test coverage
npm run test:cov
```

### Issue 4: Build Fails

```bash
# Problem: Build fails
npm run build

# Solution 1: Clean and rebuild
rm -rf dist node_modules
npm install
npm run build

# Solution 2: Check dependencies
npm ls

# Solution 3: Update dependencies
npm update
```

### Issue 5: Git Conflicts

```bash
# Problem: Merge conflicts
git merge main

# Solution 1: Abort and rebase
git merge --abort
git rebase main

# Solution 2: Resolve conflicts manually
# Edit conflicted files
git add .
git rebase --continue

# Solution 3: Use merge tool
git mergetool
```

---

## 📊 Quality Metrics

### Code Quality Goals

```bash
✅ ESLint: 0 errors, 0 warnings
✅ Test Coverage: >80%
✅ TypeScript: Strict mode, no 'any'
✅ Build Time: <2 minutes
✅ Bundle Size: Optimized
✅ Performance: Fast load times
✅ Accessibility: WCAG 2.1 AA
```

### Monitoring

```bash
# Code quality
- ESLint errors: 0
- TypeScript errors: 0
- Test coverage: 85%+
- Code duplication: <5%

# Performance
- API response time: <500ms
- Page load time: <3s
- Bundle size: <500KB
- Lighthouse score: >90
```

---

## 🎓 Best Practices Summary

### DO:
✅ Follow linting rules strictly
✅ Write comprehensive tests
✅ Document complex code
✅ Use proper TypeScript types
✅ Keep commits small and focused
✅ Review your own code first
✅ Ask questions when unsure
✅ Update documentation
✅ Consider performance
✅ Handle errors properly

### DON'T:
❌ Use 'any' type
❌ Leave unused code
❌ Skip tests
❌ Ignore linting errors
❌ Commit directly to main
❌ Push broken code
❌ Leave TODO comments
❌ Copy-paste without understanding
❌ Ignore code review feedback
❌ Rush deployment

---

## 📚 Additional Resources

- [Linting Rules](./.claude/linting-rules.md)
- [Project Guidelines](./.claude/rules.md)
- [Code Generation Protocol](./.claude/code-generation-protocol.md)
- [Development Guide](../docs/Development-Guide.md)
- [Testing Checklist](../docs/Testing-Checklist.md)

---

**Following this workflow ensures high-quality, maintainable code that passes all quality gates.**
