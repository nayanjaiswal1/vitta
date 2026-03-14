import { useState, useEffect, useCallback, useRef } from 'react';
import { useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SearchConfig, FieldConfig, FormSection } from '../types';
import { FormField } from './FormField';
import { Loader2, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SearchFormProps<T extends Record<string, any> = any> {
  config: SearchConfig<T>;
  onSearch: (filters: T) => void;
  onClose?: () => void;
  initialValues?: Partial<T>;
  isLoading?: boolean;
  className?: string;
  placeholder?: string;
  showClearButton?: boolean;
  compact?: boolean;
}

export function SearchForm<T extends Record<string, any> = any>({
  config,
  onSearch,
  onClose,
  initialValues,
  isLoading = false,
  className,
  placeholder = 'Search...',
  showClearButton = true,
  compact = false,
}: SearchFormProps<T>) {
  const [query, setQuery] = useState('');
  const debounceRef = useRef<NodeJS.Timeout>();

  const form = useForm<T>({
    resolver: zodResolver(config.schema),
    defaultValues: { ...config.defaultValues, ...initialValues } as any,
    mode: 'onChange',
  });

  const { handleSubmit, reset, watch, setValue } = form;
  const formValues = watch();

  const performSearch = useCallback(
    (searchQuery: string, filters: Partial<T>) => {
      const searchData = {
        ...filters,
        search: searchQuery,
      } as T;

      if (config.onSearch) {
        config.onSearch(searchData);
      } else {
        onSearch(searchData);
      }
    },
    [config, onSearch],
  );

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      if (query || hasActiveFilters(formValues)) {
        performSearch(query, formValues);
      }
    }, config.debounceMs || 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, formValues, config.debounceMs, performSearch]);

  const hasActiveFilters = (values: Partial<T>) => {
    return Object.entries(values).some(
      ([key, val]) =>
        key !== 'search' && val !== undefined && val !== '' && val !== null && val !== false,
    );
  };

  const handleSubmitForm = useCallback(
    (data: T) => {
      if (config.clearOnSubmit) {
        setQuery('');
        reset({} as any);
      }
      performSearch(query, data);
    },
    [config.clearOnSubmit, performSearch, query, reset],
  );

  const handleClear = useCallback(() => {
    setQuery('');
    reset({} as any);
    performSearch('', {} as T);
  }, [reset, performSearch]);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  if (compact) {
    return (
      <div className={cn('relative', className)}>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={handleQueryChange}
          placeholder={placeholder}
          className="w-full rounded-lg border border-border bg-background py-2 pl-10 pr-10 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {isLoading && (
          <Loader2 className="absolute right-10 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={handleQueryChange}
          placeholder={placeholder}
          className="w-full rounded-lg border border-border bg-background py-3 pl-11 pr-24 text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </div>

      {config.sections.length > 0 && (
        <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-4">
          {config.sections.map((section, sectionIndex) => (
            <SearchSection key={sectionIndex} section={section} form={form} />
          ))}

          <div className="flex items-center justify-between gap-3">
            {showClearButton && hasActiveFilters(formValues) && (
              <button
                type="button"
                onClick={handleClear}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
                Clear filters
              </button>
            )}
            <div className="flex items-center gap-2 ml-auto">
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Search
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

interface SearchSectionProps<T extends Record<string, any> = any> {
  section: FormSection<T>;
  form: UseFormReturn<T>;
}

function SearchSection<T extends Record<string, any> = any>({
  section,
  form,
}: SearchSectionProps<T>) {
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
          <FormField key={fieldIndex} field={field as any} form={form as any} />
        ))}
      </div>
    </div>
  );
}

export default SearchForm;
