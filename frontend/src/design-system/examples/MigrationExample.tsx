/**
 * Design System Migration Example
 *
 * This file demonstrates how to migrate from old component patterns
 * to the enforced design system.
 */

import { Button } from '../components/Button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '../components/Card';

/* ============================================================================
 * EXAMPLE 1: Button Migration
 * ============================================================================ */

// ❌ BEFORE: Hardcoded classes, conditional logic
function OldButton() {
  const isDarkMode = true; // Some state

  return (
    <button
      className={`
        px-4 py-2 rounded-lg font-medium
        ${isDarkMode ? 'bg-blue-400 text-gray-900' : 'bg-blue-600 text-white'}
        hover:${isDarkMode ? 'bg-blue-300' : 'bg-blue-700'}
      `}
    >
      Click Me
    </button>
  );
}

// ✅ AFTER: Design system with variant API
function NewButton() {
  return (
    <Button variant="default" size="default">
      Click Me
    </Button>
  );
}

/* ============================================================================
 * EXAMPLE 2: Card Migration
 * ============================================================================ */

// ❌ BEFORE: Hardcoded spacing, dark mode classes
function OldCard() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        Account Balance
      </h3>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Your current account balance
      </p>
      <div className="pt-4">
        <p className="text-3xl font-mono font-bold text-green-600 dark:text-green-400">
          $1,234.56
        </p>
      </div>
      <div className="flex justify-end gap-2 mt-4">
        <button className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 rounded">
          Cancel
        </button>
        <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded">
          Confirm
        </button>
      </div>
    </div>
  );
}

// ✅ AFTER: Design system components
function NewCard() {
  return (
    <Card variant="default">
      <CardHeader>
        <CardTitle>Account Balance</CardTitle>
        <CardDescription>Your current account balance</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-mono font-bold text-success">$1,234.56</p>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="secondary" size="sm">
          Cancel
        </Button>
        <Button variant="default" size="sm">
          Confirm
        </Button>
      </CardFooter>
    </Card>
  );
}

/* ============================================================================
 * EXAMPLE 3: Color Usage
 * ============================================================================ */

// ❌ BEFORE: Hardcoded color values
function OldColorUsage() {
  return (
    <div>
      <div className="bg-blue-500 text-white p-4">Primary content</div>
      <div className="bg-red-500 text-white p-4">Destructive action</div>
      <div className="bg-green-500 text-white p-4">Success message</div>
      <div className="bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white p-4">
        Muted content
      </div>
    </div>
  );
}

// ✅ AFTER: Semantic color tokens
function NewColorUsage() {
  return (
    <div>
      <div className="bg-primary text-primary-foreground p-4">Primary content</div>
      <div className="bg-destructive text-destructive-foreground p-4">Destructive action</div>
      <div className="bg-success text-success-foreground p-4">Success message</div>
      <div className="bg-muted text-muted-foreground p-4">Muted content</div>
    </div>
  );
}

/* ============================================================================
 * EXAMPLE 4: Interactive States
 * ============================================================================ */

// ❌ BEFORE: Manual hover states
function OldInteractiveCard() {
  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-lg transition-all cursor-pointer">
      Click me
    </div>
  );
}

// ✅ AFTER: Built-in interactive variant
function NewInteractiveCard() {
  return (
    <Card variant="default" interactive onClick={() => console.log('clicked')}>
      <CardContent>Click me</CardContent>
    </Card>
  );
}

/* ============================================================================
 * EXAMPLE 5: Spacing
 * ============================================================================ */

// ❌ BEFORE: Arbitrary spacing values
function OldSpacing() {
  return (
    <div className="space-y-3">
      <div className="px-5 py-3">Item 1</div>
      <div className="px-5 py-3">Item 2</div>
      <div className="px-5 py-3">Item 3</div>
    </div>
  );
}

// ✅ AFTER: Design system spacing scale (4px base)
function NewSpacing() {
  return (
    <div className="space-y-4">
      {/* Using spacing tokens: 4, 6, 8, 12, etc. */}
      <div className="px-4 py-3">Item 1</div>
      <div className="px-4 py-3">Item 2</div>
      <div className="px-4 py-3">Item 3</div>
    </div>
  );
}

/* ============================================================================
 * EXAMPLE 6: Typography
 * ============================================================================ */

// ❌ BEFORE: Hardcoded font sizes and weights
function OldTypography() {
  return (
    <div>
      <h1 className="text-4xl font-extrabold">Heading 1</h1>
      <h2 className="text-3xl font-bold">Heading 2</h2>
      <p className="text-base font-normal">Body text</p>
      <p className="text-sm text-gray-600 dark:text-gray-400">Muted text</p>
      <code className="font-mono text-sm">Code text</code>
    </div>
  );
}

// ✅ AFTER: Semantic typography tokens
function NewTypography() {
  return (
    <div>
      <h1 className="text-heading-h1">Heading 1</h1>
      <h2 className="text-heading-h2">Heading 2</h2>
      <p className="text-body-md">Body text</p>
      <p className="text-body-sm text-muted-foreground">Muted text</p>
      <code className="text-mono-md">Code text</code>
    </div>
  );
}

/* ============================================================================
 * EXAMPLE 7: Forms
 * ============================================================================ */

// ❌ BEFORE: Inconsistent form styling
function OldForm() {
  return (
    <form className="space-y-3">
      <div>
        <label className="block text-sm font-medium mb-1">Email</label>
        <input
          type="email"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800"
        />
      </div>
      <button
        type="submit"
        className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
      >
        Submit
      </button>
    </form>
  );
}

// ✅ AFTER: Design system form components
function NewForm() {
  return (
    <form className="space-y-4">
      <div>
        <label className="block text-ui-md mb-2">Email</label>
        <input
          type="email"
          className="w-full bg-input-background text-input-foreground border-input-border rounded-input px-3 py-2 focus:border-input-focus focus:ring-2 focus:ring-ring"
        />
      </div>
      <Button type="submit" variant="default" className="w-full">
        Submit
      </Button>
    </form>
  );
}

/* ============================================================================
 * EXAMPLE 8: Dashboard Widget
 * Complete real-world example
 * ============================================================================ */

// ❌ BEFORE: Mixed patterns, theme conditionals
function OldDashboardWidget() {
  const isDark = true;

  return (
    <div
      className={`
        ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}
        rounded-lg border p-6 shadow-sm
      `}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          Total Balance
        </h3>
        <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
          View Details
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Assets</p>
          <p className="text-2xl font-bold text-green-500">$10,234.56</p>
        </div>
        <div>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Liabilities</p>
          <p className="text-2xl font-bold text-red-500">-$2,456.78</p>
        </div>
      </div>

      <div className={`mt-4 pt-4 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex justify-between items-center">
          <p className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
            Net Worth
          </p>
          <p className="text-3xl font-bold text-blue-600">$7,777.78</p>
        </div>
      </div>
    </div>
  );
}

// ✅ AFTER: Pure design system
function NewDashboardWidget() {
  return (
    <Card variant="default">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Total Balance</CardTitle>
          <Button variant="default" size="sm">
            View Details
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <p className="text-body-sm text-muted-foreground">Assets</p>
          <p className="text-2xl font-bold text-success">$10,234.56</p>
        </div>
        <div>
          <p className="text-body-sm text-muted-foreground">Liabilities</p>
          <p className="text-2xl font-bold text-destructive">-$2,456.78</p>
        </div>
      </CardContent>

      <CardFooter className="border-t border-divider pt-4">
        <div className="flex justify-between items-center w-full">
          <p className="text-ui-md">Net Worth</p>
          <p className="text-3xl font-bold text-primary">$7,777.78</p>
        </div>
      </CardFooter>
    </Card>
  );
}

// Export all examples
export const MigrationExamples = {
  OldButton,
  NewButton,
  OldCard,
  NewCard,
  OldColorUsage,
  NewColorUsage,
  OldInteractiveCard,
  NewInteractiveCard,
  OldSpacing,
  NewSpacing,
  OldTypography,
  NewTypography,
  OldForm,
  NewForm,
  OldDashboardWidget,
  NewDashboardWidget,
};
