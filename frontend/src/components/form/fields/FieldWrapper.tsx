import { ReactNode, useId, cloneElement, isValidElement } from 'react';
import { FormInput } from '@/components/ui/form-input';
import { AlertCircle } from 'lucide-react';
import { createAriaDescribedBy } from '@/utils/accessibility';

export interface ControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid': 'true' | 'false';
  'aria-required': 'true' | 'false';
}

interface FieldWrapperProps {
  label: string;
  error?: string;
  required?: boolean;
  description?: string;
  /** A single control, or a function that spreads the given props onto the control it wraps. */
  children: ReactNode | ((control: ControlProps) => ReactNode);
  /** Set for a set of choices: the label then names the group instead of one control. */
  group?: boolean;
}

export function FieldWrapper({
  label,
  error,
  required,
  description,
  children,
  group,
}: FieldWrapperProps) {
  const id = useId();
  const labelId = useId();
  const descriptionId = useId();
  const errorId = useId();

  const control: ControlProps = {
    id,
    'aria-describedby': createAriaDescribedBy(
      description ? descriptionId : undefined,
      error ? errorId : undefined,
    ),
    'aria-invalid': error ? 'true' : 'false',
    'aria-required': required ? 'true' : 'false',
  };

  const content =
    typeof children === 'function'
      ? children(control)
      : !group && isValidElement<Record<string, unknown>>(children)
        ? cloneElement(children, { ...control })
        : children;
  const Label = group ? 'span' : 'label';

  return (
    <div
      className="space-y-2"
      {...(group && {
        role: 'group',
        'aria-labelledby': labelId,
        'aria-describedby': control['aria-describedby'],
      })}
    >
      <Label
        id={labelId}
        {...(!group && { htmlFor: id })}
        className="block text-sm font-medium text-foreground"
      >
        {label}
        {required && (
          <span className="ml-1 text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </Label>

      {content}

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
