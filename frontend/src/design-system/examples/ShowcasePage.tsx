/**
 * Design System Showcase Page
 *
 * Interactive page demonstrating all design system components.
 * Includes theme toggle and component examples.
 */

import { useState } from 'react';
import { useTheme } from '../providers/ThemeProvider';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Input,
  Label,
  Select,
  Textarea,
  Badge,
  Alert,
  AlertTitle,
  AlertDescription,
} from '../components';

export function DesignSystemShowcase() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [inputValue, setInputValue] = useState('');

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">
              Design System Showcase
            </h1>
            <p className="text-muted-foreground">
              All components in both light and dark themes
            </p>
          </div>

          {/* Theme Toggle */}
          <div className="flex gap-2">
            <Button
              variant={theme === 'light' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('light')}
            >
              Light
            </Button>
            <Button
              variant={theme === 'dark' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('dark')}
            >
              Dark
            </Button>
            <Button
              variant={theme === 'system' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme('system')}
            >
              System
            </Button>
          </div>
        </div>

        {/* Current Theme Info */}
        <Alert variant="info">
          <AlertTitle>Active Theme</AlertTitle>
          <AlertDescription>
            Mode: <strong>{theme}</strong> | Resolved:{' '}
            <strong>{resolvedTheme}</strong>
          </AlertDescription>
        </Alert>

        {/* Buttons Section */}
        <Card>
          <CardHeader>
            <CardTitle>Buttons</CardTitle>
            <CardDescription>
              All button variants and sizes using design system tokens
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Variants */}
            <div>
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground">
                Variants
              </h3>
              <div className="flex flex-wrap gap-3">
                <Button variant="default">Default</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link</Button>
              </div>
            </div>

            {/* Sizes */}
            <div>
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground">
                Sizes
              </h3>
              <div className="flex items-center flex-wrap gap-3">
                <Button size="sm">Small</Button>
                <Button size="default">Default</Button>
                <Button size="lg">Large</Button>
                <Button size="icon">🎨</Button>
              </div>
            </div>

            {/* States */}
            <div>
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground">
                States
              </h3>
              <div className="flex flex-wrap gap-3">
                <Button>Normal</Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Badges Section */}
        <Card>
          <CardHeader>
            <CardTitle>Badges</CardTitle>
            <CardDescription>
              Status badges for different semantic states
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="destructive">Destructive</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="error">Error</Badge>
              <Badge variant="info">Info</Badge>
              <Badge variant="muted">Muted</Badge>
              <Badge variant="outline">Outline</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Form Components */}
        <Card>
          <CardHeader>
            <CardTitle>Form Components</CardTitle>
            <CardDescription>
              Inputs, selects, and textareas using design tokens
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Input */}
            <div className="space-y-2">
              <Label htmlFor="input-demo">Input Field</Label>
              <Input
                id="input-demo"
                placeholder="Type something..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Value: {inputValue || 'empty'}
              </p>
            </div>

            {/* Input Sizes */}
            <div className="space-y-2">
              <Label>Input Sizes</Label>
              <div className="space-y-2">
                <Input inputSize="sm" placeholder="Small input" />
                <Input inputSize="default" placeholder="Default input" />
                <Input inputSize="lg" placeholder="Large input" />
              </div>
            </div>

            {/* Input Error State */}
            <div className="space-y-2">
              <Label htmlFor="input-error">Input with Error</Label>
              <Input
                id="input-error"
                error
                placeholder="This field has an error"
              />
              <p className="text-xs text-error">This field is required</p>
            </div>

            {/* Select */}
            <div className="space-y-2">
              <Label htmlFor="select-demo" required>
                Select Field
              </Label>
              <Select id="select-demo">
                <option value="">Select an option...</option>
                <option value="1">Option 1</option>
                <option value="2">Option 2</option>
                <option value="3">Option 3</option>
              </Select>
            </div>

            {/* Textarea */}
            <div className="space-y-2">
              <Label htmlFor="textarea-demo">Textarea</Label>
              <Textarea
                id="textarea-demo"
                placeholder="Enter a description..."
                rows={4}
              />
            </div>
          </CardContent>
        </Card>

        {/* Alerts Section */}
        <Card>
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
            <CardDescription>
              Alert components for different message types
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert variant="default">
              <AlertTitle>Default Alert</AlertTitle>
              <AlertDescription>
                This is a default alert message using card colors.
              </AlertDescription>
            </Alert>

            <Alert variant="info">
              <AlertTitle>Information</AlertTitle>
              <AlertDescription>
                This is an informational message for the user.
              </AlertDescription>
            </Alert>

            <Alert variant="success">
              <AlertTitle>Success!</AlertTitle>
              <AlertDescription>
                Your operation completed successfully.
              </AlertDescription>
            </Alert>

            <Alert variant="warning">
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                Please review this information before proceeding.
              </AlertDescription>
            </Alert>

            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                An error occurred while processing your request.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Cards Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card variant="default">
            <CardHeader>
              <CardTitle>Default Card</CardTitle>
              <CardDescription>Standard card with border and shadow</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                This is the default card variant.
              </p>
            </CardContent>
          </Card>

          <Card variant="elevated">
            <CardHeader>
              <CardTitle>Elevated Card</CardTitle>
              <CardDescription>Card with stronger shadow</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                This card appears to float above the surface.
              </p>
            </CardContent>
          </Card>

          <Card variant="outline">
            <CardHeader>
              <CardTitle>Outline Card</CardTitle>
              <CardDescription>Card with border only</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                This card has only a border, no shadow.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Interactive Card */}
        <Card variant="default" interactive>
          <CardHeader>
            <CardTitle>Interactive Card</CardTitle>
            <CardDescription>Click this card to see hover effect</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This card has hover states and cursor pointer.
            </p>
          </CardContent>
          <CardFooter className="justify-between">
            <Button variant="ghost" size="sm">
              Cancel
            </Button>
            <Button variant="default" size="sm">
              Confirm
            </Button>
          </CardFooter>
        </Card>

        {/* Color Tokens */}
        <Card>
          <CardHeader>
            <CardTitle>Semantic Color Tokens</CardTitle>
            <CardDescription>
              All colors are theme-agnostic and update automatically
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="h-20 rounded-lg bg-primary mb-2" />
                <p className="text-xs font-mono">bg-primary</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-secondary mb-2" />
                <p className="text-xs font-mono">bg-secondary</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-destructive mb-2" />
                <p className="text-xs font-mono">bg-destructive</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-success mb-2" />
                <p className="text-xs font-mono">bg-success</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-warning mb-2" />
                <p className="text-xs font-mono">bg-warning</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-muted mb-2" />
                <p className="text-xs font-mono">bg-muted</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-accent mb-2" />
                <p className="text-xs font-mono">bg-accent</p>
              </div>
              <div>
                <div className="h-20 rounded-lg bg-card border border-border mb-2" />
                <p className="text-xs font-mono">bg-card</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Typography */}
        <Card>
          <CardHeader>
            <CardTitle>Typography Scale</CardTitle>
            <CardDescription>
              Consistent type hierarchy using design tokens
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h1 className="text-4xl font-bold mb-1">Heading 1</h1>
              <p className="text-xs text-muted-foreground font-mono">text-4xl font-bold</p>
            </div>
            <div>
              <h2 className="text-3xl font-bold mb-1">Heading 2</h2>
              <p className="text-xs text-muted-foreground font-mono">text-3xl font-bold</p>
            </div>
            <div>
              <h3 className="text-2xl font-semibold mb-1">Heading 3</h3>
              <p className="text-xs text-muted-foreground font-mono">
                text-2xl font-semibold
              </p>
            </div>
            <div>
              <p className="text-base mb-1">Body text - Regular paragraph content</p>
              <p className="text-xs text-muted-foreground font-mono">text-base</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                Smaller text for secondary information
              </p>
              <p className="text-xs text-muted-foreground font-mono">
                text-sm text-muted-foreground
              </p>
            </div>
            <div>
              <code className="font-mono text-sm">const value = 123.45;</code>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                font-mono text-sm
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <Card variant="outline">
          <CardContent className="pt-6">
            <div className="text-center text-sm text-muted-foreground">
              <p>
                <strong>Design System v1.0</strong>
              </p>
              <p className="mt-2">
                All components are theme-agnostic and built with design tokens.
              </p>
              <p className="mt-1">
                See{' '}
                <code className="text-xs bg-muted px-1 py-0.5 rounded">
                  frontend/src/design-system/README.md
                </code>{' '}
                for documentation.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
