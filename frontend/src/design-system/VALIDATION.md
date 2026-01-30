# Design System Validation Guide

## Automated Validation

### ESLint Rules (Recommended)

Add these custom ESLint rules to catch design system violations:

```json
{
  "rules": {
    "no-restricted-syntax": [
      "error",
      {
        "selector": "Literal[value=/#[0-9a-fA-F]{3,6}/]",
        "message": "Hardcoded hex colors are not allowed. Use design system color tokens."
      },
      {
        "selector": "Literal[value=/rgb\\(/]",
        "message": "Hardcoded RGB colors are not allowed. Use design system color tokens."
      },
      {
        "selector": "Literal[value=/hsl\\(/]",
        "message": "Hardcoded HSL colors are not allowed. Use design system color tokens."
      }
    ],
    "no-restricted-properties": [
      "error",
      {
        "object": "*",
        "property": "style",
        "message": "Inline styles are not allowed. Use design system components and tokens."
      }
    ]
  }
}
```

### Stylelint Rules

Add to `.stylelintrc.json`:

```json
{
  "rules": {
    "color-no-hex": true,
    "declaration-property-value-disallowed-list": {
      "/.*/": ["/rgb/", "/hsl/", "/#/"]
    }
  }
}
```

## Manual Code Review Checklist

Use this checklist when reviewing PRs:

### Color Usage
- [ ] No hex colors (`#fff`, `#000000`)
- [ ] No RGB/HSL values (`rgb(255,0,0)`, `hsl(200,50%,50%)`)
- [ ] No Tailwind color scales (`blue-500`, `gray-800`)
- [ ] Only semantic tokens used (`bg-primary`, `text-muted-foreground`)

### Spacing
- [ ] No arbitrary spacing (`p-[13px]`, `mt-[2.5rem]`)
- [ ] Uses spacing scale (`p-4`, `gap-6`, `space-y-8`)
- [ ] Consistent with 4px base unit

### Typography
- [ ] No hardcoded font sizes (`text-[17px]`)
- [ ] Uses typography scale (`text-sm`, `text-lg`, `text-2xl`)
- [ ] No inline font-weight values

### Theme Handling
- [ ] No conditional theme logic (`{theme === 'dark' ? ... : ...}`)
- [ ] No `dark:` Tailwind variants
- [ ] No `useTheme` checks in component logic (only in toggle UI)
- [ ] Component works in all themes

### Component Patterns
- [ ] Uses variant API (not string concatenation)
- [ ] Uses existing design system components
- [ ] No component rebuilding (uses primitives)
- [ ] Props follow design system conventions

### Border Radius
- [ ] No arbitrary radius (`rounded-[12px]`)
- [ ] Uses semantic tokens (`rounded-button`, `rounded-card`)

### Shadows
- [ ] No custom box-shadow values
- [ ] Uses semantic shadow tokens (`shadow-card`, `shadow-modal`)

### Animations
- [ ] No custom duration values
- [ ] Uses animation tokens
- [ ] Respects `prefers-reduced-motion`

## Violation Examples

### ❌ Color Violations

```tsx
// Hardcoded hex
<div className="bg-[#3b82f6]">Content</div>

// Hardcoded RGB
<div style={{ backgroundColor: 'rgb(59, 130, 246)' }}>Content</div>

// Tailwind color scale
<div className="bg-blue-500">Content</div>

// Conditional theming
<div className={isDark ? 'bg-gray-800' : 'bg-white'}>Content</div>

// Dark mode variant
<div className="bg-white dark:bg-gray-800">Content</div>
```

### ✅ Color Fixes

```tsx
// Semantic tokens
<div className="bg-primary">Content</div>
<div className="bg-card">Content</div>
<div className="bg-muted">Content</div>
```

### ❌ Spacing Violations

```tsx
// Arbitrary value
<div className="p-[13px]">Content</div>

// Inconsistent scale
<div className="mt-3 mb-5">Content</div> // 12px and 20px (not following 4px base)
```

### ✅ Spacing Fixes

```tsx
// Spacing scale
<div className="p-4">Content</div> // 16px

// Consistent scale
<div className="mt-4 mb-4">Content</div> // Both 16px
```

### ❌ Component Violations

```tsx
// String concatenation
function BadButton({ variant, size }) {
  const baseClasses = 'px-4 py-2 rounded';
  const variantClasses = variant === 'primary'
    ? 'bg-blue-500 text-white'
    : 'bg-gray-200 text-gray-900';

  return (
    <button className={`${baseClasses} ${variantClasses}`}>
      Click
    </button>
  );
}

// Rebuilding existing component
function MyCustomButton() {
  return (
    <button className="inline-flex items-center justify-center bg-primary text-primary-foreground px-4 py-2 rounded-md">
      Click
    </button>
  );
}
```

### ✅ Component Fixes

```tsx
// Variant API
import { Button } from '@/design-system';

function GoodButton() {
  return (
    <Button variant="default" size="default">
      Click
    </Button>
  );
}
```

## Testing Themes

### Manual Theme Testing

Test all UI in both themes:

1. **Light Mode**:
   - Check contrast ratios
   - Verify all states (hover, active, disabled)
   - Check form validation states

2. **Dark Mode**:
   - Same checks as light mode
   - Ensure no hardcoded colors show through
   - Check shadows are visible

### Automated Theme Testing

```tsx
import { render } from '@testing-library/react';
import { ThemeProvider } from '@/design-system';

describe('Component Theme Tests', () => {
  it('renders correctly in light theme', () => {
    const { container } = render(
      <ThemeProvider defaultTheme="light">
        <YourComponent />
      </ThemeProvider>
    );
    expect(container).toMatchSnapshot();
  });

  it('renders correctly in dark theme', () => {
    const { container } = render(
      <ThemeProvider defaultTheme="dark">
        <YourComponent />
      </ThemeProvider>
    );
    expect(container).toMatchSnapshot();
  });
});
```

## Common Violations & Fixes

### 1. Hardcoded Button Styles

**❌ Violation:**
```tsx
<button className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded">
  Click
</button>
```

**✅ Fix:**
```tsx
<Button variant="default" size="default">Click</Button>
```

### 2. Custom Card Styles

**❌ Violation:**
```tsx
<div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border">
  Content
</div>
```

**✅ Fix:**
```tsx
<Card variant="default">
  <CardContent>Content</CardContent>
</Card>
```

### 3. Theme-Aware Text Color

**❌ Violation:**
```tsx
<p className="text-gray-900 dark:text-white">Text</p>
```

**✅ Fix:**
```tsx
<p className="text-foreground">Text</p>
```

### 4. Custom Input Styling

**❌ Violation:**
```tsx
<input className="border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 rounded" />
```

**✅ Fix:**
```tsx
<input className="bg-input-background text-input-foreground border-input-border rounded-input px-3 py-2 focus:border-input-focus" />
```

## Browser DevTools Inspection

### Finding Hardcoded Values

1. Open DevTools
2. Inspect element
3. Look for:
   - Inline `style` attributes (should be none)
   - Hardcoded color values in classes
   - Arbitrary Tailwind values `[...]`

### Verifying Theme Switching

1. Open DevTools
2. Switch theme via UI
3. Check `<html>` element's CSS variables
4. All `--*` variables should update
5. NO class changes on elements (no `.dark` added)

## CI/CD Integration

### Pre-commit Hook

```bash
#!/bin/bash
# .git/hooks/pre-commit

echo "Running design system validation..."

# Check for hardcoded hex colors
if git diff --cached | grep -E "className.*#[0-9a-fA-F]{3,6}"; then
  echo "❌ Hardcoded hex colors detected!"
  exit 1
fi

# Check for dark: variants
if git diff --cached | grep -E "className.*dark:"; then
  echo "❌ Dark mode variants detected! Use theme-agnostic tokens."
  exit 1
fi

echo "✅ Design system validation passed"
```

### GitHub Actions

```yaml
name: Design System Validation

on: [pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Check for hardcoded colors
        run: |
          if grep -r "className.*#[0-9a-fA-F]" src/; then
            echo "Hardcoded colors found!"
            exit 1
          fi
      - name: Check for dark variants
        run: |
          if grep -r "dark:" src/; then
            echo "Dark mode variants found!"
            exit 1
          fi
```

## Reporting Violations

When you find a violation:

1. **Document it**: Take screenshot, note file/line
2. **Classify severity**:
   - **Critical**: Breaks theming (dark: variants, hardcoded colors)
   - **High**: Inconsistent patterns (string concatenation)
   - **Medium**: Non-semantic usage (using spacing tokens incorrectly)
   - **Low**: Missing opportunities (could use component but doesn't)
3. **Create issue**: Include before/after code examples
4. **Suggest fix**: Provide corrected code

## Questions?

For questions about design system validation, see:
- `frontend/src/design-system/README.md` - Full documentation
- `frontend/src/design-system/examples/MigrationExample.tsx` - Migration patterns
