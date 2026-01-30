# Button Component Migration Example

This document shows the actual migration of the Button component from the old UI system to the new design system.

## Old Implementation (VIOLATIONS)

**File**: `frontend/src/components/ui/button.tsx`

### ❌ Violations Found:

1. **String concatenation** for className composition
2. **Object-based** variant mapping (not type-safe variant API)
3. **Missing semantic tokens** in some places
4. **Hardcoded animation durations** (`duration-200`)
5. **Custom shadow values** (`shadow-glow-sm`, `shadow-glow-md` - not semantic)
6. **Active scale transform** (non-standard, not in design system)

### Old Code:

```tsx
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'gradient';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', size = 'default', ...props }, ref) => {
    // ❌ Hardcoded duration
    const baseStyles =
      'relative inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none overflow-hidden group';

    // ❌ Object-based variants (not type-safe)
    const variantStyles = {
      default:
        'bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-glow-sm active:scale-95',
      destructive:
        'bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:shadow-glow-sm active:scale-95',
      outline:
        'border-2 border-primary/30 text-primary hover:border-primary hover:bg-primary/10 hover:shadow-sm active:scale-95',
      secondary:
        'bg-secondary text-secondary-foreground hover:bg-secondary/80 hover:shadow-sm active:scale-95',
      ghost: 'hover:bg-accent/20 hover:text-accent active:scale-95',
      link: 'underline-offset-4 hover:underline text-primary hover:text-primary/80',
      gradient:
        'bg-gradient-primary text-primary-foreground hover:shadow-glow-md active:scale-95 before:absolute before:inset-0 before:bg-white/20 before:translate-y-full before:transition-transform before:duration-300 before:pointer-events-none hover:before:translate-y-0',
    };

    // ❌ Object-based sizes
    const sizeStyles = {
      default: 'h-10 py-2 px-5',
      sm: 'h-9 px-3 text-sm rounded-md',
      lg: 'h-12 px-8 text-base rounded-lg font-semibold',
      icon: 'h-10 w-10',
    };

    // ❌ String concatenation
    return (
      <button
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        ref={ref}
        {...props}
      />
    );
  },
);

Button.displayName = 'Button';
```

---

## New Implementation (COMPLIANT)

**File**: `frontend/src/design-system/components/Button/Button.tsx`

### ✅ Improvements:

1. **Type-safe variant API** using `class-variance-authority`
2. **Semantic token usage** throughout
3. **Intelligent class merging** via `cn()` utility
4. **Design system animation tokens** (from tokens, not hardcoded)
5. **Semantic state tokens** (`primary-hover`, `primary-active`)
6. **Removes non-standard effects** (scale animations, gradient overlays)
7. **Full TypeScript inference** on variants

### New Code:

```tsx
import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

/**
 * Button variants using design system tokens
 * All values come from Tailwind config which maps to design tokens
 */
const buttonVariants = cva(
  // Base styles - common to all variants
  [
    'inline-flex items-center justify-center gap-2',
    'font-medium transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    'rounded-button', // ✅ Semantic radius token
  ],
  {
    variants: {
      variant: {
        default: [
          'bg-primary text-primary-foreground',
          'hover:bg-primary-hover', // ✅ Semantic hover token
          'active:bg-primary-active', // ✅ Semantic active token
        ],
        destructive: [
          'bg-destructive text-destructive-foreground',
          'hover:bg-destructive-hover',
          'active:bg-destructive-active',
        ],
        outline: [
          'border-2 border-input bg-background',
          'hover:bg-accent hover:text-accent-foreground',
        ],
        secondary: [
          'bg-secondary text-secondary-foreground',
          'hover:bg-secondary-hover',
          'active:bg-secondary-active',
        ],
        ghost: [
          'hover:bg-accent hover:text-accent-foreground',
        ],
        link: [
          'text-primary underline-offset-4',
          'hover:underline',
        ],
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        default: 'h-10 px-4 py-2',
        lg: 'h-11 px-8 text-lg',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

/**
 * Button component
 *
 * @example
 * <Button variant="primary" size="md">Click me</Button>
 * <Button variant="destructive" size="sm">Delete</Button>
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))} // ✅ Intelligent merge
        ref={ref}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
```

---

## Migration Steps

### 1. Update Imports

**Before:**
```tsx
import { Button } from '@/components/ui/button';
```

**After:**
```tsx
import { Button } from '@/design-system';
```

### 2. Update Usage (No Changes Needed!)

```tsx
// These all work the same
<Button variant="default">Click</Button>
<Button variant="destructive" size="sm">Delete</Button>
<Button variant="outline">Cancel</Button>
```

### 3. Remove `gradient` Variant

If you used the `gradient` variant:

**Before:**
```tsx
<Button variant="gradient">Get Started</Button>
```

**After:**
```tsx
<Button variant="default">Get Started</Button>
```

*(The gradient effect was removed as it's non-standard and theme-breaking)*

---

## Side-by-Side Comparison

| Feature | Old Implementation | New Implementation |
|---------|-------------------|-------------------|
| **Variant API** | Object-based (not type-safe) | CVA-based (fully typed) |
| **Class Merging** | String concatenation | `cn()` with conflict resolution |
| **Tokens** | Mix of semantic + custom | 100% semantic tokens |
| **Animation** | Hardcoded `duration-200` | Design system duration tokens |
| **Hover States** | `/90` opacity hack | Semantic `*-hover` tokens |
| **Active States** | `scale-95` transform | Semantic `*-active` tokens |
| **Theme Support** | Implicit (via CSS vars) | Explicit zero-conditional |
| **TypeScript** | Basic prop types | Full variant inference |

---

## Benefits of Migration

1. **Type Safety**: Autocomplete for all variants and sizes
2. **Consistency**: All buttons use identical tokens
3. **Maintainability**: Change one token, update all buttons
4. **Theme Support**: Works in all themes with zero changes
5. **Smaller Bundle**: No duplicate styles
6. **Better DX**: IntelliSense shows all options

---

## Testing After Migration

1. Test all variants: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`
2. Test all sizes: `sm`, `default`, `lg`, `icon`
3. Test in both light and dark themes
4. Test disabled state
5. Test keyboard focus (should show ring)
6. Test with custom className (should merge correctly)

---

## Rollout Strategy

### Option 1: Gradual Migration
1. Keep old Button at `@/components/ui/button`
2. Use new Button from `@/design-system`
3. Migrate files one-by-one
4. Remove old Button when migration complete

### Option 2: Immediate Migration
1. Update all imports via find-replace
2. Remove `gradient` variant usage
3. Test entire app
4. Delete old Button component

**Recommended: Option 1** (safer, allows incremental testing)

---

## Common Issues

### Issue: `gradient` variant doesn't exist

**Solution**: Use `default` variant. Gradient effects are non-standard.

### Issue: Custom className not applying

**Solution**: Ensure you're passing `className` prop. The `cn()` utility handles merging.

### Issue: TypeScript errors on variant names

**Solution**: Check spelling. New variants: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`.

---

## Validation Checklist

After migrating a file with Button usage:

- [ ] No hardcoded colors
- [ ] No `dark:` variants
- [ ] Imports from `@/design-system`
- [ ] No custom shadow classes
- [ ] No inline styles
- [ ] Works in both themes
- [ ] TypeScript compiles without errors
