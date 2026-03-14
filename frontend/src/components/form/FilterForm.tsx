import { useState, useEffect, useCallback } from 'react';
import { useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FilterConfig, FieldConfig, FormSection } from '../types';
import { FormField } from './FormField';
import { Loader2, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface FilterFormProps<T extends Record<string, any> = any> {
  config: FilterConfig<T>;
  onApply: (filters: T) => void;
  onClose?: () => void;
  initialValues?: Partial<T>;
  isLoading?: boolean;
  className?: string;
  showActions?: boolean;
}

export function FilterForm<T extends Record<string, any> = any>({
  config,
  onApply,
  onClose,
  initialValues,
  isLoading = false,
  className,
  showActions = true,
}: FilterFormProps<T>) {
  const form = useForm<T>({
    resolver: zodResolver(config.schema),
    defaultValues: { ...config.defaultValues, ...initialValues } as any,
    mode: 'onChange',
  });

  const { handleSubmit, reset, watch } = form;
  const formValues = watch();

  const [hasFilters, setHasFilters] = useState(false);

  useEffect(() => {
    const subscription = watch((value) => {
      const hasActiveFilters = Object.entries(value).some(
        ([key, val]) => val !== undefined && val !== '' && val !== null && val !== false,
      );
      setHasFilters(hasActiveFilters);
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  const onSubmit = useCallback(
    (data: T) => {
      const cleanedFilters = Object.fromEntries(
        Object.entries(data).filter(
          ([, value]) => value !== undefined && value !== '' && value !== null && value !== false,
        ),
      ) as T;
      onApply(cleanedFilters);
    },
    [onApply],
  );

  const handleClear = useCallback(() => {
    reset({} as any);
    config.onClear?.();
    onApply({} as T);
  }, [reset, config, onApply]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn('space-y-4', className)}>
      {config.sections.map((section, sectionIndex) => (
        <FilterSection key={sectionIndex} section={section} form={form} />
      ))}

      {showActions && (
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasFilters || isLoading}
            className={cn(
              'flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors',
              hasFilters
                ? 'text-foreground hover:bg-accent'
                : 'text-muted-foreground cursor-not-allowed opacity-50',
            )}
          >
            <X className="h-4 w-4" />
            {config.clearButtonLabel || 'Clear All'}
          </button>

          <div className="flex items-center gap-2">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {config.applyButtonLabel || 'Apply Filters'}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

interface FilterSectionProps<T extends Record<string, any> = any> {
  section: FormSection<T>;
  form: UseFormReturn<T>;
}

function FilterSection<T extends Record<string, any> = any>({
  section,
  form,
}: FilterSectionProps<T>) {
  const values = watch(form);
  const shouldShow = !section.condition || evaluateCondition(section.condition, values);

  if (!shouldShow) return null;

  return (
    <div className="space-y-3">
      {section.title && (
        <div>
          <h3 className="text-sm font-medium text-foreground">{section.title}</h3>
          {section.description && (
            <p className="text-xs text-muted-foreground">{section.description}</p>
          )}
        </div>
      )}

      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: section.columns
            ? `repeat(${section.columns}, minmax(0, 1fr))`
            : '1fr',
        }}
      >
        {section.fields.map((field, fieldIndex) => (
          <FilterField key={`${sectionIndex}-${fieldIndex}`} field={field} form={form} />
        ))}
      </div>
    </div>
  );
}

interface FilterFieldProps<T extends Record<string, any> = any> {
  field: FieldConfig<T>;
  form: UseFormReturn<T>;
}

function FilterField<T extends Record<string, any> = any>({ field, form }: FilterFieldProps<T>) {
  return <FormField field={field as any} form={form as any} />;
}

function watch(form: UseFormReturn<any>): any {
  const { watch } = form;
  return watch();
}

function evaluateCondition(condition: any, values: Record<string, any>): boolean {
  if (typeof condition === 'function') {
    return condition(values);
  }
  return true;
}

export default FilterForm;
