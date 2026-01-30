#!/bin/bash
# Pre-commit hook for Design System enforcement
# Save as .git/hooks/pre-commit and chmod +x

echo "🎨 Running Design System validation..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

VIOLATIONS=0

# Check for hardcoded hex colors in staged files
echo "  Checking for hardcoded hex colors..."
if git diff --cached --name-only | grep -E '\.(tsx?|jsx?)$' | xargs grep -nE 'className.*#[0-9a-fA-F]{3,6}' 2>/dev/null; then
  echo -e "${RED}❌ Hardcoded hex colors detected!${NC}"
  echo "   Use semantic tokens: bg-primary, text-success, etc."
  VIOLATIONS=$((VIOLATIONS + 1))
fi

# Check for dark: variants
echo "  Checking for dark: variants..."
if git diff --cached --name-only | grep -E '\.(tsx?|jsx?)$' | xargs grep -nE 'dark:' 2>/dev/null; then
  echo -e "${RED}❌ Dark mode variants detected!${NC}"
  echo "   Use theme-agnostic tokens instead of 'dark:' prefix"
  VIOLATIONS=$((VIOLATIONS + 1))
fi

# Check for Tailwind color scales (bg-blue-500, text-red-600, etc.)
echo "  Checking for Tailwind color scales..."
if git diff --cached --name-only | grep -E '\.(tsx?|jsx?)$' | xargs grep -nE 'className.*(bg|text|border)-(blue|red|green|yellow|purple|pink|indigo|gray|slate)-(50|100|200|300|400|500|600|700|800|900)' 2>/dev/null; then
  echo -e "${RED}❌ Tailwind color scales detected!${NC}"
  echo "   Use semantic tokens: bg-primary instead of bg-blue-500"
  VIOLATIONS=$((VIOLATIONS + 1))
fi

# Check for inline styles
echo "  Checking for inline styles..."
if git diff --cached --name-only | grep -E '\.(tsx?|jsx?)$' | xargs grep -nE 'style={{' 2>/dev/null; then
  echo -e "${YELLOW}⚠️  Inline styles detected!${NC}"
  echo "   Consider using design system tokens instead"
  # Don't count as violation, just warn
fi

# Check for arbitrary Tailwind values
echo "  Checking for arbitrary Tailwind values..."
if git diff --cached --name-only | grep -E '\.(tsx?|jsx?)$' | xargs grep -nE 'className.*\[[0-9]+px\]' 2>/dev/null; then
  echo -e "${YELLOW}⚠️  Arbitrary Tailwind values detected!${NC}"
  echo "   Use spacing scale: p-4, mt-6, gap-8, etc."
  # Don't count as violation, just warn
fi

# Summary
if [ $VIOLATIONS -gt 0 ]; then
  echo ""
  echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo -e "${RED}✗ Design System validation failed with $VIOLATIONS violation(s)${NC}"
  echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo ""
  echo "Fix violations before committing."
  echo "See: frontend/src/design-system/README.md"
  exit 1
else
  echo ""
  echo -e "${GREEN}✓ Design System validation passed${NC}"
  exit 0
fi
