/**
 * Design System
 *
 * Central export for the entire design system.
 *
 * @usage
 * import { Button, Card, spacing, useTheme } from '@/design-system'
 */

// Tokens
export * from './tokens';

// Themes
export * from './themes';

// Providers
export * from './providers/ThemeProvider';

// Components
export * from './components';

// Utils
export * from './utils/cn';

// Re-export individual components for direct imports
export { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card';
export { Input } from './Input';
export { Label } from './Label';
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './Select';
export { Textarea } from '@components/ui/textarea';
export { Alert, AlertDescription } from './Alert';
export { Badge } from './Badge';
export {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './Dialog';
export { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs';
export { Avatar } from '@components/ui/avatar';
export { Progress } from './Progress';
export { Switch } from '@components/ui/switch';
export { Checkbox } from './Checkbox';
export { RadioGroup, RadioGroupItem } from './RadioGroup';
export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './DropdownMenu';
export { Popover } from '@components/ui/popover';
export { Tooltip } from '@components/ui/tooltip';
export { Skeleton } from '@components/ui/skeleton';
export { ScrollArea } from './ScrollArea';
export {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './Table';
export { Calendar } from '@components/ui/calendar';

// Aliases for common component patterns
export { Modal } from './Modal';
export { LoadingSpinner } from './LoadingSpinner';
export { ElegantTable } from './ElegantTable';

// State boundaries
export { QueryBoundary } from '@components/ui/QueryBoundary';
export { EmptyState, EmptyStates, LoadingState, ErrorState } from '@components/ui/EmptyState';
