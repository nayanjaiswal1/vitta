import { cn, fieldControlClassName, fieldErrorClassName } from '@/lib/utils';

export {
  Select,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@nayanjaiswal1/kit/ui/select';

// Canonical native-<select> styling, shared by every native select in the app so they all
// match the Input component's look (bg-input-background, not the page bg-background).
export function selectClassName({
  size = 'default',
  error,
  className,
}: {
  size?: 'sm' | 'default' | 'field';
  error?: boolean;
  className?: string;
} = {}) {
  const sizeClasses: Record<NonNullable<typeof size>, string> = {
    sm: 'h-8 px-2.5',
    default: 'h-9 px-3',
    field: 'px-4 py-2.5',
  };
  return cn(
    fieldControlClassName,
    'text-sm cursor-pointer',
    sizeClasses[size],
    error && fieldErrorClassName,
    className,
  );
}
