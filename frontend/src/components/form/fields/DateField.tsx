import { memo } from 'react';
import { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { FieldConfig } from '@/types/form.types';
import { FieldWrapper } from './FieldWrapper';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar, Popover, PopoverContent, PopoverTrigger } from '@/design-system';
import { CalendarDateBadge } from '@/components/ui/CalendarDateBadge';
import { format, parseISO, isValid } from 'date-fns';
import { cn } from '@/lib/utils';

interface DateFieldProps<TFieldValues extends FieldValues> {
  field: FieldConfig<TFieldValues>;
  form: UseFormReturn<TFieldValues>;
  error?: string;
}

function DateFieldComponent<TFieldValues extends FieldValues>({
  field,
  form,
  error,
}: DateFieldProps<TFieldValues>) {
  const { register, watch, setValue } = form;

  // datetime-local still needs a time component, keep the native picker for that
  if (field.type === 'datetime-local') {
    return (
      <FieldWrapper
        label={field.label}
        error={error}
        required={field.required}
        description={field.description}
      >
        {(control) => (
          <div className="relative">
            <input
              {...control}
              {...register(field.name, {
                onChange: (e) => field.onChange?.(e.target.value, form),
              })}
              type={field.type}
              disabled={field.disabled}
              readOnly={field.readonly}
              min={field.min}
              max={field.max}
              className={cn(
                'w-full rounded-lg border px-4 py-2.5 pr-10 text-sm transition-all',
                error
                  ? 'border-destructive/30 bg-destructive/10 focus:border-destructive focus:ring-destructive'
                  : 'border-border bg-background focus:border-primary/20 focus:ring-primary',
                (field.disabled || field.readonly) &&
                  'cursor-not-allowed bg-muted/10 text-muted-foreground',
                'focus:outline-none focus:ring-2 focus:ring-opacity-50',
                field.className,
              )}
            />
            <CalendarIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        )}
      </FieldWrapper>
    );
  }

  const rawValue = watch(field.name as Path<TFieldValues>) as unknown as string | undefined;
  const selectedDate = rawValue && isValid(parseISO(rawValue)) ? parseISO(rawValue) : undefined;

  return (
    <FieldWrapper
      label={field.label}
      error={error}
      required={field.required}
      description={field.description}
    >
      {(control) => (
        <Popover>
          <PopoverTrigger asChild>
            <button
              {...control}
              type="button"
              disabled={field.disabled || field.readonly}
              className={cn(
                'inline-flex w-fit items-center gap-2 rounded-lg text-left text-sm transition-all',
                selectedDate
                  ? 'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 rounded-md'
                  : cn(
                      'border px-3 py-1.5',
                      error
                        ? 'border-destructive/30 bg-destructive/10 focus:border-destructive focus:ring-destructive'
                        : 'border-border bg-background hover:bg-accent/30 focus:border-primary/20 focus:ring-primary',
                      'focus:outline-none focus:ring-2 focus:ring-opacity-50',
                    ),
                (field.disabled || field.readonly) && 'cursor-not-allowed opacity-60',
                field.className,
              )}
            >
              {selectedDate ? (
                <CalendarDateBadge date={selectedDate} />
              ) : (
                <>
                  <CalendarIcon className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {field.placeholder || 'Pick a date'}
                  </span>
                </>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={(date) => {
                if (date) {
                  setValue(field.name as Path<TFieldValues>, format(date, 'yyyy-MM-dd') as any, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }
              }}
            />
          </PopoverContent>
        </Popover>
      )}
    </FieldWrapper>
  );
}

export const DateField = memo(DateFieldComponent) as typeof DateFieldComponent;
