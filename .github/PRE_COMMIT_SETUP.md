# Pre-Commit Hooks Setup Guide

## Overview

Pre-commit hooks automatically run linting, formatting, and tests before each commit, ensuring code quality and preventing bad code from entering the repository.

---

## 🚀 Quick Setup (Recommended)

### Option 1: Using Husky (Recommended)

**1. Install Husky:**
```bash
# In project root
npm install --save-dev husky
npx husky install
```

**2. Create Pre-Commit Hook:**
```bash
# Create pre-commit hook
npx husky add .husky/pre-commit "npm run pre-commit"
```

**3. Add Pre-Commit Script to package.json:**
```json
{
  "scripts": {
    "pre-commit": "npm run lint-staged"
  }
}
```

### Option 2: Using lint-staged (Advanced)

**1. Install Dependencies:**
```bash
npm install --save-dev husky lint-staged
npx husky install
```

**2. Create Pre-Commit Hook:**
```bash
npx husky add .husky/pre-commit "npx lint-staged"
```

**3. Configure lint-staged in package.json:**
```json
{
  "lint-staged": {
    "backend/src/**/*.ts": [
      "eslint --fix",
      "prettier --write",
      "npm --prefix backend test -- --findRelatedTests --passWithNoTests"
    ],
    "frontend/src/**/*.{ts,tsx}": [
      "eslint --fix",
      "prettier --write",
      "npm --prefix frontend test -- --findRelatedTests --passWithNoTests"
    ]
  }
}
```

---

## 📝 Manual Pre-Commit Hook (Without Husky)

### For Unix/Linux/Mac:

**1. Create Hook File:**
```bash
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/sh

echo "🔍 Running pre-commit checks..."

# Backend checks
if [ -d "backend" ]; then
  echo "📦 Checking backend..."
  cd backend

  # Lint
  echo "  ⚡ Linting..."
  npm run lint || exit 1

  # Format check
  echo "  🎨 Checking formatting..."
  npm run format:check || exit 1

  # Tests
  echo "  🧪 Running tests..."
  npm test || exit 1

  cd ..
fi

# Frontend checks
if [ -d "frontend" ]; then
  echo "📱 Checking frontend..."
  cd frontend

  # Lint
  echo "  ⚡ Linting..."
  npm run lint || exit 1

  # Format check
  echo "  🎨 Checking formatting..."
  npm run format:check || exit 1

  # Tests
  echo "  🧪 Running tests..."
  npm test || exit 1

  cd ..
fi

echo "✅ All pre-commit checks passed!"
exit 0
EOF

# Make executable
chmod +x .git/hooks/pre-commit
```

### For Windows (PowerShell):

**1. Create Hook File:**
```powershell
$hookContent = @'
#!/bin/sh

echo "🔍 Running pre-commit checks..."

# Backend checks
if [ -d "backend" ]; then
  echo "📦 Checking backend..."
  cd backend
  npm run lint || exit 1
  npm run format:check || exit 1
  npm test || exit 1
  cd ..
fi

# Frontend checks
if [ -d "frontend" ]; then
  echo "📱 Checking frontend..."
  cd frontend
  npm run lint || exit 1
  npm run format:check || exit 1
  npm test || exit 1
  cd ..
fi

echo "✅ All pre-commit checks passed!"
exit 0
'@

$hookContent | Out-File -FilePath .git/hooks/pre-commit -Encoding UTF8
```

---

## 🛠️ Pre-Commit Checks

The pre-commit hook runs the following checks:

### Backend Checks
```bash
cd backend

# 1. ESLint - Code quality
npm run lint

# 2. Prettier - Code formatting
npm run format:check

# 3. Tests - Unit tests
npm test

# 4. TypeScript - Compilation (optional)
npm run build
```

### Frontend Checks
```bash
cd frontend

# 1. ESLint - Code quality
npm run lint

# 2. Prettier - Code formatting
npm run format:check

# 3. Tests - Unit tests
npm test

# 4. TypeScript - Compilation (optional)
npm run build
```

---

## ⚙️ Configuration Files

### .husky/pre-commit
```bash
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

# Run lint-staged
npx lint-staged

# Optional: Run tests
npm run test:changed
```

### lint-staged Configuration

**Option 1: In package.json**
```json
{
  "lint-staged": {
    "*.ts": [
      "eslint --fix",
      "prettier --write"
    ],
    "*.{ts,tsx}": [
      "eslint --fix",
      "prettier --write"
    ]
  }
}
```

**Option 2: In .lintstagedrc.json**
```json
{
  "backend/src/**/*.ts": [
    "eslint --fix",
    "prettier --write",
    "jest --bail --findRelatedTests"
  ],
  "frontend/src/**/*.{ts,tsx}": [
    "eslint --fix",
    "prettier --write",
    "vitest related --run"
  ]
}
```

---

## 🔧 Customization

### Skip Specific Checks

**Skip linting:**
```bash
SKIP_LINT=1 git commit -m "message"
```

**Skip tests:**
```bash
SKIP_TESTS=1 git commit -m "message"
```

**Skip all checks (not recommended):**
```bash
git commit --no-verify -m "message"
```

### Modified Pre-Commit Hook with Skip Options

```bash
#!/bin/sh

echo "🔍 Running pre-commit checks..."

# Backend checks
if [ "$SKIP_LINT" != "1" ]; then
  echo "⚡ Linting backend..."
  cd backend && npm run lint || exit 1
  cd ..
fi

if [ "$SKIP_FORMAT" != "1" ]; then
  echo "🎨 Checking backend formatting..."
  cd backend && npm run format:check || exit 1
  cd ..
fi

if [ "$SKIP_TESTS" != "1" ]; then
  echo "🧪 Running backend tests..."
  cd backend && npm test || exit 1
  cd ..
fi

# Frontend checks
if [ "$SKIP_LINT" != "1" ]; then
  echo "⚡ Linting frontend..."
  cd frontend && npm run lint || exit 1
  cd ..
fi

if [ "$SKIP_FORMAT" != "1" ]; then
  echo "🎨 Checking frontend formatting..."
  cd frontend && npm run format:check || exit 1
  cd ..
fi

if [ "$SKIP_TESTS" != "1" ]; then
  echo "🧪 Running frontend tests..."
  cd frontend && npm test || exit 1
  cd ..
fi

echo "✅ All checks passed!"
```

---

## 📊 Performance Optimization

### Only Check Changed Files

```json
{
  "lint-staged": {
    "backend/src/**/*.ts": [
      "eslint --fix",
      "prettier --write",
      "jest --bail --findRelatedTests --passWithNoTests"
    ]
  }
}
```

### Parallel Execution

```json
{
  "scripts": {
    "pre-commit": "run-p lint:* test:*",
    "lint:backend": "cd backend && npm run lint",
    "lint:frontend": "cd frontend && npm run lint",
    "test:backend": "cd backend && npm test -- --changed",
    "test:frontend": "cd frontend && npm test -- --changed"
  }
}
```

---

## 🐛 Troubleshooting

### Hook Not Running

**Problem:** Pre-commit hook doesn't execute

**Solution:**
```bash
# Make hook executable
chmod +x .git/hooks/pre-commit

# Verify hook exists
ls -la .git/hooks/pre-commit

# Test hook manually
.git/hooks/pre-commit
```

### Hook Failing Incorrectly

**Problem:** Hook fails even though code is correct

**Solution:**
```bash
# Run checks manually to see exact error
cd backend && npm run lint
cd backend && npm run format:check
cd backend && npm test

# Fix issues then try commit again
```

### Slow Hook Execution

**Problem:** Pre-commit takes too long

**Solution:**
```bash
# Option 1: Only run on changed files
npm install --save-dev lint-staged

# Option 2: Skip tests in pre-commit
# Run tests in CI instead

# Option 3: Parallel execution
npm install --save-dev npm-run-all
```

---

## 🔐 Bypassing Hooks (Emergency Only)

**When to bypass:**
- Critical hotfix needed immediately
- CI will catch issues
- WIP commit for backup purposes

**How to bypass:**
```bash
# Skip pre-commit hook
git commit --no-verify -m "emergency fix"

# Or use environment variable
SKIP_CHECKS=1 git commit -m "emergency fix"
```

**⚠️ WARNING:** Always fix issues immediately after bypassing!

---

## ✅ Verification

### Test Your Hook

```bash
# Make a change
echo "// test" >> backend/src/test.ts

# Try to commit
git add backend/src/test.ts
git commit -m "test commit"

# Hook should run and verify code
# If code is bad, commit will fail
# If code is good, commit will succeed
```

### Check Hook Status

```bash
# List all hooks
ls -la .git/hooks/

# View hook content
cat .git/hooks/pre-commit

# Test hook manually
./.git/hooks/pre-commit
```

---

## 📚 Additional Hooks

### Pre-Push Hook

Runs before pushing to remote:

```bash
# Create pre-push hook
cat > .git/hooks/pre-push << 'EOF'
#!/bin/sh

echo "🚀 Running pre-push checks..."

# Run full test suite
cd backend && npm test || exit 1
cd ../frontend && npm test || exit 1

# Build both projects
cd ../backend && npm run build || exit 1
cd ../frontend && npm run build || exit 1

echo "✅ All pre-push checks passed!"
EOF

chmod +x .git/hooks/pre-push
```

### Commit-Msg Hook

Validates commit message format:

```bash
# Create commit-msg hook
cat > .git/hooks/commit-msg << 'EOF'
#!/bin/sh

# Get commit message
commit_msg=$(cat "$1")

# Check format: type(scope): subject
if ! echo "$commit_msg" | grep -qE "^(feat|fix|docs|style|refactor|test|chore)(\([a-z-]+\))?: .+$"; then
  echo "❌ Invalid commit message format!"
  echo "Expected: type(scope): subject"
  echo "Example: feat(auth): add login functionality"
  exit 1
fi

echo "✅ Commit message format valid"
EOF

chmod +x .git/hooks/commit-msg
```

---

## 🎯 Best Practices

1. **Keep Hooks Fast:** Only run essential checks
2. **Use Staged Files:** Only check files being committed
3. **Fail Fast:** Stop on first error
4. **Clear Output:** Show what's being checked
5. **Allow Bypass:** Emergency commits still possible
6. **Run in CI:** Hooks are backup, CI is source of truth
7. **Document:** Team knows what hooks do
8. **Consistent:** Same checks locally and in CI

---

## 📖 Resources

- [Husky Documentation](https://typicode.github.io/husky/)
- [lint-staged Documentation](https://github.com/okonet/lint-staged)
- [Git Hooks Documentation](https://git-scm.com/book/en/v2/Customizing-Git-Git-Hooks)
- [Project Linting Rules](./.claude/linting-rules.md)

---

**Set up pre-commit hooks to catch issues before they reach the repository!**
