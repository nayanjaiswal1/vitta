# FMS Design System

## Overview

This is a **token-first, theme-agnostic design system** built to eliminate styling inconsistency across the FMS application.

## Core Principles

### 1. Token-First Architecture
All visual values (colors, spacing, typography, etc.) are defined as design tokens. Components consume these tokens, never hardcoded values.

### 2. Zero-Conditional Theming
- NO `if (darkMode)` logic in components
- NO `dark:` Tailwind variants
- Theme switching occurs ONLY via CSS variables
- Components are completely unaware of which theme is active

### 3. Single Source of Truth
- One design system, no parallel styles
- No ad-hoc styling or local overrides
- All UI must conform to the system

### 4. Theme Scalability
- Adding a new theme requires ZERO component changes
- Themes are pure data (token value mappings)
- Perfect token shape parity across all themes

## Directory Structure

```
design-system/
├── tokens/              # Design token definitions
│   ├── spacing.tokens.ts
│   ├── typography.tokens.ts
│   ├── color.tokens.ts
│   ├── radius.tokens.ts
│   ├── shadow.tokens.ts
│   ├── animation.tokens.ts
│   ├── breakpoint.tokens.ts
│   ├── z-index.tokens.ts
│   └── index.ts
├── themes/              # Theme definitions
│   ├── theme.types.ts   # Theme shape enforcement
│   ├── light.theme.ts
│   ├── dark.theme.ts
│   └── index.ts
├── providers/           # React providers
│   └── ThemeProvider.tsx
├── components/          # Design system components
│   ├── Button/
│   ├── Card/
│   └── index.ts
├── utils/               # Utilities
│   └── cn.ts            # Class name merger
└── index.ts             # Main export
```

## Installation

### Required Dependencies

```bash
npm install class-variance-authority clsx tailwind-merge
```

### Tailwind Configuration

Replace your existing `tailwind.config.js` with `tailwind.config.design-system.js`:

```bash
mv tailwind.config.design-system.js tailwind.config.js
```

## Usage

### 1. Wrap Your App with ThemeProvider

```tsx
import { ThemeProvider } from '@/design-system';

function App() {
  return (
    <ThemeProvider defaultTheme="system">
      {/* Your app */}
    </ThemeProvider>
  );
}
```

### 2. Use Design System Components

```tsx
import { Button, Card, CardHeader, CardTitle, CardContent } from '@/design-system';

function Example() {
  return (
    <Card variant="elevated">
      <CardHeader>
        <CardTitle>Example Card</CardTitle>
      </CardHeader>
      <CardContent>
        <Button variant="default" size="lg">
          Click Me
        </Button>
      </CardContent>
    </Card>
  );
}
```

### 3. Access Theme (Only for Toggle UI)

```tsx
import { useTheme } from '@/design-system';

function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <Button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
      Toggle Theme
    </Button>
  );
}
```

## Creating New Components

### ✅ DO: Use Variant API

```tsx
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/design-system/utils/cn';

const componentVariants = cva(
  'base-classes-here',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-secondary-foreground',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        lg: 'h-12 px-6 text-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  }
);

export interface ComponentProps extends VariantProps<typeof componentVariants> {
  // props
}

export function Component({ variant, size, className }: ComponentProps) {
  return (
    <div className={cn(componentVariants({ variant, size, className }))}>
      Content
    </div>
  );
}
```

### ❌ DON'T: Use Conditional Logic

```tsx
// ❌ WRONG - Conditional theme logic
function Component({ theme }) {
  return (
    <div className={theme === 'dark' ? 'bg-gray-900' : 'bg-white'}>
      Content
    </div>
  );
}

// ❌ WRONG - Hardcoded values
function Component() {
  return (
    <div className="bg-blue-500 px-4 py-2 rounded-lg">
      Content
    </div>
  );
}
```

### ✅ DO: Use Semantic Tokens

```tsx
// ✅ CORRECT - Semantic tokens
function Component() {
  return (
    <div className="bg-primary text-primary-foreground rounded-button px-4 py-2">
      Content
    </div>
  );
}
```

## Adding a New Theme

1. Create theme file: `themes/brand.theme.ts`

```ts
import { Theme } from './theme.types';

export const brandTheme: Theme = {
  name: 'brand',
  colors: {
    // ALL keys from ThemeColors interface MUST be present
    background: '...',
    foreground: '...',
    // ... all other keys
  },
};
```

2. Register in `themes/index.ts`:

```ts
import { brandTheme } from './brand.theme';

export const themes = {
  light: lightTheme,
  dark: darkTheme,
  brand: brandTheme, // Add here
};
```

3. Update `ThemeName` type in `theme.types.ts`:

```ts
export type ThemeName = 'light' | 'dark' | 'brand' | 'system';
```

**NO component code changes required!**

## Design Tokens Reference

### Spacing Scale
Based on 4px base unit:
- `0.5` = 2px
- `1` = 4px
- `2` = 8px
- `4` = 16px
- `6` = 24px
- `8` = 32px
- `12` = 48px

### Typography Scale
- `xs` = 12px
- `sm` = 14px
- `base` = 16px
- `lg` = 18px
- `xl` = 20px
- `2xl` - `9xl` = 24px - 128px

### Semantic Colors
- `primary` - Main brand color
- `secondary` - Secondary brand color
- `destructive` - Danger/delete actions
- `success` - Success states
- `warning` - Warning states
- `error` - Error states
- `muted` - Subtle text/backgrounds
- `accent` - Accent highlights

All colors have:
- `DEFAULT` - Base color
- `foreground` - Text color on base
- `hover` - Hover state
- `active` - Active/pressed state

### Border Radius
- `sm` = 4px
- `md` = 8px
- `lg` = 12px
- `xl` = 16px
- `2xl` = 24px
- `full` = circle/pill

Semantic:
- `rounded-button` = 8px
- `rounded-input` = 8px
- `rounded-card` = 12px
- `rounded-modal` = 16px

### Shadows
- `xs` - Minimal elevation
- `sm` - Default elevation
- `md` - Moderate elevation
- `lg` - High elevation
- `xl` - Maximum elevation

Semantic:
- `shadow-card` - Default card shadow
- `shadow-card-hover` - Hovered card shadow
- `shadow-dropdown` - Dropdown/popover shadow
- `shadow-modal` - Modal overlay shadow

## Component Variants

### Button
- **Variants**: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`
- **Sizes**: `sm`, `default`, `lg`, `icon`

### Card
- **Variants**: `default`, `elevated`, `outline`, `ghost`
- **Interactive**: `true` | `false` (adds hover/click effects)

## Enforcement Rules

### Code Review Checklist
- [ ] No hardcoded colors (e.g., `#fff`, `blue-500`)
- [ ] No hardcoded spacing (e.g., `px-4` should use semantic token)
- [ ] No conditional theme logic
- [ ] No `dark:` variants
- [ ] All components use variant API
- [ ] Theme-agnostic (works in all themes)

### Automated Linting
Consider adding ESLint rules to enforce:
- No hex color values in className
- No RGB/HSL values in className
- Require variant API for components

## Migration Guide

### From Old Button to Design System Button

**Before:**
```tsx
<button className="bg-blue-500 hover:bg-blue-600 px-4 py-2 rounded text-white">
  Click
</button>
```

**After:**
```tsx
<Button variant="default" size="default">
  Click
</Button>
```

### From Old Card to Design System Card

**Before:**
```tsx
<div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
  <h3 className="text-2xl font-bold">Title</h3>
  <p className="text-gray-600 dark:text-gray-400">Description</p>
</div>
```

**After:**
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
</Card>
```

## FAQ

### Q: Can I use Tailwind utility classes directly?
**A:** Yes, but ONLY those that map to design tokens. Use `bg-primary`, not `bg-blue-500`. Use `p-4`, not arbitrary values.

### Q: What if I need a custom color?
**A:** Add it to the theme token definitions in `themes/light.theme.ts` and `themes/dark.theme.ts`. Never hardcode colors.

### Q: Can I use inline styles?
**A:** No. All styling must go through the design system.

### Q: How do I debug which theme is active?
**A:** Use the `useTheme` hook: `const { resolvedTheme } = useTheme();`. But components should NEVER check this value.

### Q: Can I create a one-off component style?
**A:** No. All components must either use existing primitives or create a new primitive that follows the design system rules.

## Support

For questions or issues with the design system, contact the frontend architecture team.
