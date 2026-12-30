import { useForm, FieldValues, FormProvider, Path, PathValue } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { FormConfig } from '@/types/form.types';
import { FormField } from './FormField';
import { Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/design-system';

import { cn } from '../../lib/utils';

interface ConfigurableFormProps<TFieldValues extends FieldValues> {
  config: FormConfig<TFieldValues>;
  /** Values written over the current ones whenever this object changes (prefill, suggestion). */
  initialValues?: Partial<TFieldValues>;
  onSubmit: (data: TFieldValues) => Promise<void> | void;
  isLoading?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  onCancel?: () => void;
  className?: string;
  /**
   * Callback that fires when form dirty state changes
   * Use this with useFormProtection hook to prevent accidental close
   */
  onDirtyChange?: (isDirty: boolean) => void;
  /**
   * Callback that fires when form changes (alias for onDirtyChange)
   */
  onFormChange?: () => void;
  /**
   * Show cancel button
   */
  showCancel?: boolean;
  /**
   * If true, buttons will not be rendered (useful when modal footer handles them)
   */
  hideButtons?: boolean;
  /**
   * Function to render extra content for a specific field
   */
  renderFieldExtra?: (name: string) => React.ReactNode;
  /**
   * Fires with (fieldName, value) whenever a field's value changes.
   */
  onFieldChange?: (fieldName: string, value: unknown) => void;
  /**
   * Extra content rendered on the same row as the Cancel/Submit buttons, left-aligned.
   */
  footerLeft?: React.ReactNode;
  /**
   * Extra content rendered before the configured sections (inside the FormProvider, so it
   * can use useFormContext to register/read fields not declared in config.sections).
   */
  childrenBefore?: React.ReactNode;
  children?: React.ReactNode;
}

export function ConfigurableForm<TFieldValues extends FieldValues>({
  config,
  initialValues,
  onSubmit,
  isLoading = false,
  submitLabel = 'Submit',
  cancelLabel = 'Cancel',
  onCancel,
  className = '',
  onDirtyChange,
  onFormChange,
  showCancel = true,
  hideButtons = false,
  renderFieldExtra,
  onFieldChange,
  footerLeft,
  childrenBefore,
  children,
}: ConfigurableFormProps<TFieldValues>) {
  const form = useForm<TFieldValues>({
    resolver: zodResolver(config.schema),
    defaultValues: config.defaultValues as any,
    mode: 'onChange',
  });

  const {
    handleSubmit,
    formState: { isDirty },
    setValue,
    watch,
  } = form;

  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    config.sections.forEach((section, index) => {
      if (section.collapsible) initial[index] = !!section.defaultExpanded;
    });
    return initial;
  });

  // Notify parent of dirty state changes for form protection
  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
    if (onFormChange && isDirty) {
      onFormChange();
    }
  }, [isDirty, onDirtyChange, onFormChange]);

  useEffect(() => {
    if (!onFieldChange) return;
    const subscription = watch((values, { name }) => {
      if (name) onFieldChange(name, (values as Record<string, unknown>)[name]);
    });
    return () => subscription.unsubscribe();
  }, [watch, onFieldChange]);

  useEffect(() => {
    for (const [name, value] of Object.entries(initialValues ?? {})) {
      setValue(name as Path<TFieldValues>, value as PathValue<TFieldValues, Path<TFieldValues>>);
    }
  }, [initialValues, setValue]);

  const onFormSubmit = handleSubmit(async (data: any) => {
    try {
      await onSubmit(data);
    } catch (error) {
      console.error('Form submission error:', error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onFormSubmit} className={cn('space-y-4', className)}>
        {childrenBefore}
        {config.sections.map((section, sectionIndex) => {
          // Check section condition
          const values = watch() as Partial<TFieldValues>;
          if (section.condition) {
            if (typeof section.condition === 'function' && !section.condition(values)) {
              return null;
            }
          }

          const isExpanded = !section.collapsible || !!expandedSections[sectionIndex];

          return (
            <div key={sectionIndex} className="space-y-4">
              {section.title && (
                <div className="border-b border-border pb-2">
                  <h3 className="text-lg font-semibold text-foreground">{section.title}</h3>
                  {section.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{section.description}</p>
                  )}
                </div>
              )}

              {section.collapsible && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSections((prev) => ({ ...prev, [sectionIndex]: !isExpanded }))
                  }
                  className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                  aria-expanded={isExpanded}
                >
                  {isExpanded
                    ? section.collapseLabel || 'Show less'
                    : section.expandLabel || 'Show more'}
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              )}

              {isExpanded && (
                <div
                  className={`
                    grid gap-4
                    ${section.columns ? `grid-cols-${section.columns}` : 'grid-cols-1'}
                  `}
                  style={{
                    gridTemplateColumns: section.columns
                      ? `repeat(${section.columns}, minmax(0, 1fr))`
                      : undefined,
                  }}
                >
                  {section.fields.map((field, fieldIndex) => {
                    const shouldShowField =
                      !field.condition ||
                      (typeof field.condition === 'function' ? field.condition(values) : true);

                    if (!shouldShowField) return null;

                    return (
                      <div
                        key={`${sectionIndex}-${fieldIndex}`}
                        style={{
                          gridColumn: field.grid?.colSpan
                            ? `span ${field.grid.colSpan}`
                            : undefined,
                          gridRow: field.grid?.rowSpan ? `span ${field.grid.rowSpan}` : undefined,
                        }}
                      >
                        <FormField
                          field={field as any}
                          form={form as any}
                          renderFieldExtra={renderFieldExtra}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {children}

        {/* Form Actions - only render if not hidden */}
        {!hideButtons && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border mt-4">
            <div className="flex flex-wrap items-center gap-3">{footerLeft}</div>
            <div className="flex items-center gap-3">
              {showCancel && onCancel && (
                <Button type="button" onClick={onCancel} disabled={isLoading} variant="outline">
                  {cancelLabel}
                </Button>
              )}
              <Button type="submit" disabled={isLoading || !isDirty} variant="default">
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {isLoading ? 'Saving...' : submitLabel}
              </Button>
            </div>
          </div>
        )}
      </form>
    </FormProvider>
  );
}
