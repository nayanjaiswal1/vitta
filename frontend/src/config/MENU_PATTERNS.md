# Menu System Patterns & Usage Guide

## Overview

The ConfigDrivenMenu system provides a unified, reusable way to build context menus, dropdown actions, and action buttons throughout the FMS application. Menus are defined as configuration objects (`MenuConfig`) and rendered by the `ConfigDrivenMenu` component.

## Key Features

- **Type-safe configuration** via `MenuConfig` interface
- **Icon support** (Lucide icons or dynamic string names)
- **Flexible variants** (default, destructive, warning, success, secondary, ghost)
- **Separators and section labels** for visual organization
- **Submenu support** for grouping related actions
- **Async action handlers** with automatic loading states
- **Confirmation dialogs** for destructive actions
- **Badges and keyboard shortcuts** for discoverability
- **Pre/post action hooks** for side effects
- **Backward compatible** with legacy API

## Type System

### MenuConfig

Root configuration object for a menu.

```typescript
interface MenuConfig {
  id: string;                    // Unique menu identifier
  items: MenuAction[];           // Array of menu items
  className?: string;            // Custom wrapper classes
  maxWidth?: string;             // Optional max-width constraint
  closeOnSelect?: boolean;       // Default: true
}
```

### MenuAction (Union Type)

Can be one of: `ActionMenuItem`, `SeparatorMenuItem`, `LabelMenuItem`, or `SubmenuMenuItem`.

### ActionMenuItem

A clickable action item in the menu.

```typescript
interface ActionMenuItem {
  id: string;
  type?: MenuItemType.ACTION;
  label: string;
  icon?: LucideIcon | string;
  variant?: MenuVariant;
  onAction: (item: ActionMenuItem) => void | Promise<void>;
  disabled?: boolean;
  hidden?: boolean;
  shortcut?: string;                    // e.g., "Cmd+S"
  badge?: string | number;              // e.g., "New", 5
  badgeVariant?: 'default' | 'destructive' | 'secondary' | 'outline';
  confirmAction?: boolean;              // Show confirmation dialog
  confirmMessage?: string;              // Custom confirmation message
  className?: string;
}
```

### SeparatorMenuItem

A visual divider between menu sections.

```typescript
interface SeparatorMenuItem {
  type: MenuItemType.SEPARATOR;
  id: string;
}
```

### LabelMenuItem

A section header/label.

```typescript
interface LabelMenuItem {
  type: MenuItemType.LABEL;
  id: string;
  label: string;
  className?: string;
}
```

### SubmenuMenuItem

A submenu grouping related actions.

```typescript
interface SubmenuMenuItem {
  type: MenuItemType.SUBMENU;
  id: string;
  label: string;
  icon?: LucideIcon | string;
  items: MenuAction[];
  disabled?: boolean;
  className?: string;
}
```

### MenuVariant

Controls the visual styling and semantic meaning of actions.

```typescript
enum MenuVariant {
  DEFAULT = 'default',           // Normal action
  DESTRUCTIVE = 'destructive',   // Delete, remove actions (red)
  WARNING = 'warning',           // Caution actions like archive (orange)
  SUCCESS = 'success',           // Positive actions (green)
  SECONDARY = 'secondary',       // Secondary actions (gray)
  GHOST = 'ghost',              // Minimal styling
}
```

## Component Usage

### Basic Usage

```typescript
import { ConfigDrivenMenu, MenuConfig, MenuVariant, MenuItemType } from '@/components/shared';
import { Edit, Trash2, Copy } from 'lucide-react';

const menuConfig: MenuConfig = {
  id: 'transaction-actions',
  items: [
    {
      id: 'edit',
      label: 'Edit',
      icon: Edit,
      onAction: () => console.log('Editing'),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: () => console.log('Deleting'),
      confirmAction: true,
      confirmMessage: 'Delete this transaction?',
    },
  ],
};

export function TransactionRow() {
  return <ConfigDrivenMenu config={menuConfig} />;
}
```

### With Pre/Post Action Hooks

```typescript
<ConfigDrivenMenu
  config={menuConfig}
  onBeforeAction={async (item) => {
    // Track analytics, validate permissions, etc.
    console.log('About to execute:', item.label);
  }}
  onAfterAction={async (item) => {
    // Refetch data, show toast, update local state
    console.log('Completed:', item.label);
  }}
/>
```

### With Custom Trigger

```typescript
<ConfigDrivenMenu
  config={menuConfig}
  trigger={<Button variant="outline">More Actions</Button>}
  triggerVariant="outline"
  triggerSize="sm"
/>
```

### ButtonMenu Variant

For a button-style trigger with optional label and icon.

```typescript
import { ButtonMenu } from '@/components/shared';
import { MoreVertical } from 'lucide-react';

<ButtonMenu
  config={menuConfig}
  icon={MoreVertical}
  label="Actions"
  showLabel={true}
  triggerVariant="ghost"
  triggerSize="sm"
/>
```

## Examples

### Transaction Row Actions

```typescript
import { createTransactionMenuConfig } from '@/config/menu-configs';

function TransactionRow({ transaction }) {
  const config = createTransactionMenuConfig(
    (id) => navigate(`/transactions/${id}/edit`),
    (id) => duplicateTransaction(id),
    (id) => shareTransaction(id),
    (id) => deleteTransaction(id),
    transaction.id,
  );

  return (
    <tr>
      <td>{transaction.amount}</td>
      <td>{transaction.date}</td>
      <td>
        <ConfigDrivenMenu config={config} />
      </td>
    </tr>
  );
}
```

### Budget Management Menu

```typescript
import { createBudgetMenuConfig } from '@/config/menu-configs';

function BudgetCard({ budget }) {
  const config = createBudgetMenuConfig(
    (id) => openEditModal(id),
    (id) => archiveBudget(id),
    (id) => openSettings(id),
    (id) => deleteBudget(id),
    budget.id,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{budget.name}</CardTitle>
        <ConfigDrivenMenu config={config} />
      </CardHeader>
    </Card>
  );
}
```

### Bulk Actions

```typescript
import { createBulkActionsMenuConfig } from '@/config/menu-configs';

function BulkActionBar({ selectedCount }) {
  const config = createBulkActionsMenuConfig(
    (count) => deleteSelected(count),
    (count) => exportSelected(count),
    (count) => tagSelected(count),
    selectedCount,
  );

  if (selectedCount === 0) return null;

  return (
    <div className="p-4 bg-blue-50">
      <div className="flex items-center gap-4">
        <span>{selectedCount} items selected</span>
        <ConfigDrivenMenu config={config} />
      </div>
    </div>
  );
}
```

### Table Row Menu

```typescript
import { createTableRowMenuConfig } from '@/config/menu-configs';

function DataTableRow({ row }) {
  const config = createTableRowMenuConfig(
    (rowId) => viewDetails(rowId),
    (rowId) => editRow(rowId),
    (rowId) => copyRow(rowId),
    (rowId) => flagForReview(rowId),
    (rowId) => deleteRow(rowId),
    row.id,
  );

  return (
    <TableRow>
      <TableCell>{row.name}</TableCell>
      <TableCell>{row.amount}</TableCell>
      <TableCell>
        <ConfigDrivenMenu config={config} triggerSize="sm" />
      </TableCell>
    </TableRow>
  );
}
```

### With Async Actions

```typescript
const menuConfig: MenuConfig = {
  id: 'async-actions',
  items: [
    {
      id: 'sync',
      label: 'Sync Data',
      icon: RefreshCw,
      onAction: async (item) => {
        // This will automatically show loading spinner
        await api.syncData();
      },
    },
    {
      id: 'export',
      label: 'Export',
      icon: Download,
      onAction: async (item) => {
        await api.export();
        // Menu closes automatically after action completes
      },
    },
  ],
};
```

### With Submenus

```typescript
const menuConfig: MenuConfig = {
  id: 'advanced-actions',
  items: [
    {
      id: 'edit',
      label: 'Edit',
      icon: Edit,
      onAction: () => editItem(),
    },
    {
      type: MenuItemType.SUBMENU,
      id: 'more-options',
      label: 'More Options',
      icon: MoreVertical,
      items: [
        {
          id: 'clone',
          label: 'Clone',
          icon: Copy,
          onAction: () => cloneItem(),
        },
        {
          id: 'archive',
          label: 'Archive',
          icon: Archive,
          variant: MenuVariant.WARNING,
          onAction: () => archiveItem(),
        },
      ],
    },
  ],
};
```

## Best Practices

### 1. Use Semantic Variants

```typescript
// Good: Variant clearly indicates action type
{
  id: 'delete',
  label: 'Delete',
  variant: MenuVariant.DESTRUCTIVE,
  onAction: () => deleteItem(),
}

// Avoid: No variant for destructive action
{
  id: 'delete',
  label: 'Delete',
  onAction: () => deleteItem(),
}
```

### 2. Provide Confirmation for Destructive Actions

```typescript
// Good: Confirm before deleting
{
  id: 'delete',
  label: 'Delete',
  variant: MenuVariant.DESTRUCTIVE,
  onAction: () => deleteItem(),
  confirmAction: true,
  confirmMessage: 'Delete this item permanently?',
}

// Avoid: No confirmation
{
  id: 'delete',
  label: 'Delete',
  onAction: () => deleteItem(),
}
```

### 3. Organize Large Menus with Sections

```typescript
// Good: Groups related actions with labels and separators
{
  id: 'section-view',
  type: MenuItemType.LABEL,
  label: 'View',
},
{
  id: 'view-details',
  label: 'View Details',
  onAction: () => viewDetails(),
},
{
  id: 'sep-1',
  type: MenuItemType.SEPARATOR,
},
{
  id: 'section-manage',
  type: MenuItemType.LABEL,
  label: 'Manage',
},
// ... more items
```

### 4. Use Descriptive Action IDs

```typescript
// Good: Clear, namespaced IDs
id: 'transaction-duplicate'
id: 'budget-archive'
id: 'account-reconcile'

// Avoid: Generic IDs
id: 'action1'
id: 'btn2'
```

### 5. Handle Loading States

```typescript
// Good: Actions show loading spinner automatically
{
  id: 'save',
  label: 'Save',
  onAction: async () => {
    // Component shows spinner while this completes
    await api.save();
  },
}
```

### 6. Use Badges for Status

```typescript
// Good: Badge shows additional information
{
  id: 'notifications',
  label: 'View Notifications',
  badge: 5,
  badgeVariant: 'destructive',
  onAction: () => openNotifications(),
}
```

### 7. Provide Keyboard Shortcuts

```typescript
// Good: Shows shortcuts for common actions
{
  id: 'edit',
  label: 'Edit',
  shortcut: 'Cmd+E',
  onAction: () => editItem(),
}
```

## Creating Reusable Menu Configs

Store menu config creators in `frontend/src/config/menu-configs.ts`:

```typescript
// Define a factory function
export const createMyMenuConfig = (
  onAction1: (id: string) => void,
  onAction2: (id: string) => void,
  itemId: string,
): MenuConfig => ({
  id: `my-menu-${itemId}`,
  items: [
    {
      id: 'action1',
      label: 'Action 1',
      onAction: () => onAction1(itemId),
    },
    {
      id: 'action2',
      label: 'Action 2',
      onAction: () => onAction2(itemId),
    },
  ],
});

// Use in component
import { createMyMenuConfig } from '@/config/menu-configs';

function MyComponent({ itemId }) {
  const config = createMyMenuConfig(
    (id) => handleAction1(id),
    (id) => handleAction2(id),
    itemId,
  );
  return <ConfigDrivenMenu config={config} />;
}
```

## Icon Usage

### Using Lucide Icons

```typescript
import { Edit, Trash2, Share2 } from 'lucide-react';

const menuConfig: MenuConfig = {
  id: 'my-menu',
  items: [
    {
      id: 'edit',
      label: 'Edit',
      icon: Edit,  // Direct component reference
      onAction: () => {},
    },
  ],
};
```

### Using Dynamic Icon Names

```typescript
const menuConfig: MenuConfig = {
  id: 'my-menu',
  items: [
    {
      id: 'edit',
      label: 'Edit',
      icon: 'Edit',  // String name (must match Lucide icon name)
      onAction: () => {},
    },
  ],
};
```

## Backward Compatibility

The component maintains backward compatibility with the legacy API:

```typescript
// Legacy API (still works)
<ConfigDrivenMenu
  label="Actions"
  actions={[
    {
      id: 'edit',
      label: 'Edit',
      icon: Edit,
      onClick: () => editItem(),
    },
  ]}
/>

// New API (recommended)
<ConfigDrivenMenu
  config={{
    id: 'actions',
    items: [
      {
        id: 'edit',
        label: 'Edit',
        icon: Edit,
        onAction: () => editItem(),
      },
    ],
  }}
/>
```

## Accessibility

The component automatically handles:

- ARIA labels on trigger buttons
- Keyboard navigation (arrow keys, enter)
- Focus management
- Role attributes
- Semantic HTML

## API Reference

### ConfigDrivenMenu Props

```typescript
interface ConfigDrivenMenuProps {
  config?: MenuConfig;                           // New API
  label?: string;                                // Legacy API
  actions?: MenuActionItem[];                    // Legacy API
  trigger?: ReactNode;                           // Custom trigger
  triggerClassName?: string;
  triggerVariant?: 'default' | 'outline' | 'ghost' | 'secondary';
  triggerSize?: 'default' | 'sm' | 'lg' | 'icon';
  onBeforeAction?: (item: ActionMenuItem) => void | Promise<void>;
  onAfterAction?: (item: ActionMenuItem) => void | Promise<void>;
  disabled?: boolean;
  // Legacy props
  triggerIcon?: 'vertical' | 'horizontal';
  contentClassName?: string;
  align?: 'start' | 'center' | 'end';
  triggerAriaLabel?: string;
  width?: string;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}
```

### ButtonMenu Props

```typescript
interface ButtonMenuProps {
  config: MenuConfig;
  label?: string;
  icon?: any;
  showLabel?: boolean;
  triggerVariant?: 'default' | 'outline' | 'ghost' | 'secondary';
  triggerSize?: 'default' | 'sm' | 'lg' | 'icon';
  // ... other ConfigDrivenMenuProps
}
```

## Migration Guide

To migrate from ad-hoc menu implementations:

1. **Identify menu patterns** in your components
2. **Create a MenuConfig** in `menu-configs.ts`
3. **Replace hardcoded menus** with `ConfigDrivenMenu`
4. **Test thoroughly** for behavior parity

Example migration:

```typescript
// Before
function TransactionRow({ transaction }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>⋮</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => editTransaction(transaction.id)}>
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => deleteTransaction(transaction.id)}>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// After
function TransactionRow({ transaction }) {
  const config = createTransactionMenuConfig(
    editTransaction,
    deleteTransaction,
    transaction.id,
  );
  return <ConfigDrivenMenu config={config} />;
}
```

## Troubleshooting

### Icons Not Showing

Ensure the icon prop is either:
- A Lucide icon component directly imported
- A valid Lucide icon name as a string

```typescript
// ✓ Correct
icon: Edit  // Imported component
icon: 'Edit'  // String name

// ✗ Wrong
icon: 'EditIcon'  // Wrong name
```

### Menu Not Closing

Check the `closeOnSelect` setting:

```typescript
// Menu stays open after action
{
  id: 'my-menu',
  closeOnSelect: false,
  items: [...]
}

// Menu closes after action (default)
{
  id: 'my-menu',
  items: [...]
}
```

### Loading State Not Showing

Ensure the action handler is async:

```typescript
// ✓ Shows loading spinner
onAction: async () => {
  await api.save();
}

// ✗ Won't show loading spinner
onAction: () => {
  api.save();  // Missing await
}
```

## Related Documentation

- Design System: `frontend/src/design-system/README.md`
- Button Component: `frontend/src/design-system/Button/`
- DropdownMenu: `frontend/src/design-system/DropdownMenu/`
