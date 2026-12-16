import { ReactNode, useId, cloneElement, isValidElement } from 'react';
import { FormInput } from '@/components/ui/form-input';
import { AlertCircle } from 'lucide-react';
import { createAriaDescribedBy } from '@/utils/accessibility';

interface FieldWrapperProps {
  label: string;
  error?: string;
  required?: boolean;
  description?: string;
  children: ReactNode;
  htmlFor?: string;
}

export function FieldWrapper({
  label,
  error,
  required,
  description,
  children,
  htmlFor,
}: FieldWrapperProps) {
  const descriptionId = useId();
  const errorId = useId();

  // Pass aria-describedby to children if they accept it
  const childrenWithAria = isValidElement<Record<string, unknown>>(children)
    ? cloneElement(children, {
        'aria-describedby': createAriaDescribedBy(
          description ? descriptionId : undefined,
          error ? errorId : undefined,
        ),
        'aria-invalid': error ? 'true' : 'false',
        'aria-required': required ? 'true' : 'false',
      })
    : children;

  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-foreground">
        {label}
        {required && (
          <span className="ml-1 text-destructive" aria-label="required">
            *
          </span>
        )}
      </label>

      {childrenWithAria}

      {description && (
        <p id={descriptionId} className="text-xs text-muted-foreground mt-1.5">
          {description}
        </p>
      )}

      {error && (
        <div
          id={errorId}
          className="flex items-center gap-1.5 text-xs text-destructive mt-1.5"
          role="alert"
          aria-live="polite"
        >
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
