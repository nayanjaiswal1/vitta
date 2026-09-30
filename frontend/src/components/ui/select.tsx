import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// Canonical native-<select> styling, shared by every select in the app so they all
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
    'rounded-input border bg-input-background text-sm text-input-foreground transition-colors cursor-pointer',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    'disabled:cursor-not-allowed disabled:bg-input-disabled disabled:opacity-60',
    sizeClasses[size],
    error ? 'border-input-error focus-visible:ring-input-error' : 'border-input-border',
    className,
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  error?: boolean;
  fullWidth?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ children, value, onValueChange, error, fullWidth, className = '', ...props }, ref) => {
    return (
      <div className={`relative ${fullWidth ? 'w-full' : ''}`}>
        <select
          ref={ref}
          value={value}
          onChange={(e) => onValueChange?.(e.target.value)}
          className={selectClassName({
            error,
            className: cn(
              'flex items-center justify-between pr-10 appearance-none',
              fullWidth && 'w-full',
              className,
            ),
          })}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
          aria-hidden="true"
        />
      </div>
    );
  },
);

Select.displayName = 'Select';

export const SelectGroup = ({ children }: { children: React.ReactNode }) => <>{children}</>;
SelectGroup.displayName = 'SelectGroup';

export const SelectLabel = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={`px-2 py-1.5 text-xs font-semibold text-muted-foreground ${className ?? ''}`}>
    {children}
  </div>
);
SelectLabel.displayName = 'SelectLabel';

export const SelectSeparator = ({ className }: { className?: string }) => (
  <hr className={`-mx-1 my-1 border-border ${className ?? ''}`} />
);
SelectSeparator.displayName = 'SelectSeparator';

export const SelectScrollUpButton = () => null;
SelectScrollUpButton.displayName = 'SelectScrollUpButton';

export const SelectScrollDownButton = () => null;
SelectScrollDownButton.displayName = 'SelectScrollDownButton';

export const SelectTrigger = ({
  children,
  id: _id,
  className: _className,
}: {
  children: React.ReactNode;
  id?: string;
  className?: string;
}) => <>{children}</>;
export const SelectValue = ({ placeholder }: { placeholder?: string }) => (
  <option value="" disabled>
    {placeholder}
  </option>
);
export const SelectContent = ({
  children,
  id: _id,
  className: _className,
}: {
  children: React.ReactNode;
  id?: string;
  className?: string;
}) => <>{children}</>;
export const SelectItem = ({
  value,
  children,
  disabled,
}: {
  value: string;
  children: React.ReactNode;
  disabled?: boolean;
}) => (
  <option value={value} className="py-2 px-3" disabled={disabled}>
    {children}
  </option>
);
