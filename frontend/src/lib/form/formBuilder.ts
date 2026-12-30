/**
 * Advanced Form Configuration Builder
 * Provides comprehensive utilities for creating form configs
 */

import { z } from 'zod';
import {
  FormConfig,
  FormSection,
  FieldConfig,
  SelectOption,
  FieldCondition,
  FilterConfig,
  SearchConfig,
} from './types';

/**
 * Field condition evaluator
 */
export function evaluateCondition(
  condition: FieldCondition | ((values: Record<string, any>) => boolean),
  values: Record<string, any>,
): boolean {
  if (typeof condition === 'function') {
    return condition(values);
  }

  const fieldValue = values[condition.field];

  if (condition.equals !== undefined) {
    return fieldValue === condition.equals;
  }
  if (condition.notEquals !== undefined) {
    return fieldValue !== condition.notEquals;
  }
  if (condition.contains !== undefined) {
    return String(fieldValue).includes(condition.contains);
  }
  if (condition.gt !== undefined) {
    return Number(fieldValue) > condition.gt;
  }
  if (condition.lt !== undefined) {
    return Number(fieldValue) < condition.lt;
  }
  if (condition.isEmpty !== undefined) {
    return condition.isEmpty ? !fieldValue : !!fieldValue;
  }
  if (condition.isNotEmpty !== undefined) {
    return condition.isNotEmpty ? !!fieldValue : !fieldValue;
  }

  return true;
}

/**
 * Validators for schema creation
 */
export const validators = {
  email: (message = 'Invalid email address') => z.string().email(message),

  password: (minLength = 6, message?: string) =>
    z.string().min(minLength, message || `Password must be at least ${minLength} characters`),

  required: (message = 'This field is required') => z.string().min(1, message),

  optional: () => z.string().optional(),

  number: (message = 'Must be a valid number') => z.number({ error: message }),

  positiveNumber: (message = 'Must be a positive number') => z.number().positive(message),

  date: (message = 'Invalid date') =>
    z.string().refine((val) => !val || !isNaN(Date.parse(val)), message),

  url: (message = 'Invalid URL') => z.string().url(message),

  phone: (message = 'Invalid phone number') =>
    z
      .string()
      .regex(/^\+?[\d\s\-()]*$/, message)
      .optional(),

  minLength: (min: number, message?: string) =>
    z.string().min(min, message || `Must be at least ${min} characters`),

  maxLength: (max: number, message?: string) =>
    z.string().max(max, message || `Must be at most ${max} characters`),

  regex: (pattern: RegExp, message: string) => z.string().regex(pattern, message),

  oneOf: (choices: readonly [string, ...string[]], message?: string) =>
    z.enum(choices, {
      error: message || `Must be one of: ${choices.join(', ')}`,
    }),
};

/**
 * Common field configurations
 */
export const commonFields = {
  email: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'email',
    label: 'Email Address',
    type: 'email',
    required: true,
    placeholder: 'you@example.com',
    ...overrides,
  }),

  password: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'password',
    label: 'Password',
    type: 'password',
    required: true,
    placeholder: '••••••••',
    ...overrides,
  }),

  confirmPassword: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'confirmPassword',
    label: 'Confirm Password',
    type: 'password',
    required: true,
    placeholder: '••••••••',
    ...overrides,
  }),

  name: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'name',
    label: 'Name',
    type: 'text',
    required: true,
    placeholder: 'Enter name',
    ...overrides,
  }),

  firstName: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'firstName',
    label: 'First Name',
    type: 'text',
    required: true,
    placeholder: 'John',
    ...overrides,
  }),

  lastName: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'lastName',
    label: 'Last Name',
    type: 'text',
    required: true,
    placeholder: 'Doe',
    ...overrides,
  }),

  fullName: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'fullName',
    label: 'Full Name',
    type: 'text',
    required: true,
    placeholder: 'John Doe',
    ...overrides,
  }),

  description: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'description',
    label: 'Description',
    type: 'textarea',
    required: false,
    placeholder: 'Add a description (optional)',
    ...overrides,
  }),

  amount: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'amount',
    label: 'Amount',
    type: 'number',
    required: true,
    placeholder: '0.00',
    ...overrides,
  }),

  currency: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'amount',
    label: 'Amount',
    type: 'currency',
    required: true,
    placeholder: '0.00',
    step: 0.01,
    ...overrides,
  }),

  percentage: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'percentage',
    label: 'Percentage',
    type: 'percentage',
    required: false,
    placeholder: '0',
    min: 0,
    max: 100,
    step: 0.1,
    ...overrides,
  }),

  date: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'date',
    label: 'Date',
    type: 'date',
    required: true,
    ...overrides,
  }),

  startDate: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'startDate',
    label: 'Start Date',
    type: 'date',
    required: false,
    ...overrides,
  }),

  endDate: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'endDate',
    label: 'End Date',
    type: 'date',
    required: false,
    ...overrides,
  }),

  datetime: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'datetime',
    label: 'Date & Time',
    type: 'datetime-local',
    required: true,
    ...overrides,
  }),

  category: (
    categories: SelectOption[],
    overrides?: Partial<FieldConfig<any>>,
  ): FieldConfig<any> => ({
    name: 'categoryId',
    label: 'Category',
    type: 'select',
    required: true,
    options: categories,
    placeholder: 'Select a category',
    ...overrides,
  }),

  account: (accounts: SelectOption[], overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'accountId',
    label: 'Account',
    type: 'select',
    required: true,
    options: accounts,
    placeholder: 'Select an account',
    ...overrides,
  }),

  notes: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'notes',
    label: 'Notes',
    type: 'textarea',
    required: false,
    placeholder: 'Add notes (optional)',
    ...overrides,
  }),

  phone: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'phone',
    label: 'Phone Number',
    type: 'text',
    required: false,
    placeholder: '+1 234 567 8900',
    ...overrides,
  }),

  search: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'search',
    label: 'Search',
    type: 'searchable-select',
    required: false,
    placeholder: 'Search...',
    ...overrides,
  }),

  color: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'color',
    label: 'Color',
    type: 'color',
    required: false,
    ...overrides,
  }),

  checkbox: (label: string, overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'checked',
    label,
    type: 'checkbox',
    required: false,
    ...overrides,
  }),

  switch: (label: string, overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'enabled',
    label,
    type: 'switch',
    required: false,
    ...overrides,
  }),

  textarea: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'content',
    label: 'Content',
    type: 'textarea',
    required: false,
    rows: 4,
    ...overrides,
  }),

  url: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'url',
    label: 'URL',
    type: 'text',
    required: false,
    placeholder: 'https://example.com',
    ...overrides,
  }),
};

/**
 * Common option generators
 */
export const commonOptions = {
  boolean: (trueLabel = 'Yes', falseLabel = 'No'): SelectOption[] => [
    { value: 'true', label: trueLabel },
    { value: 'false', label: falseLabel },
  ],

  transactionType: (): SelectOption[] => [
    { value: 'expense', label: 'Expense' },
    { value: 'income', label: 'Income' },
  ],

  status: (statuses: string[]): SelectOption[] =>
    statuses.map((status) => ({ value: status, label: status })),

  sortOrder: (): SelectOption[] => [
    { value: 'asc', label: 'Ascending' },
    { value: 'desc', label: 'Descending' },
  ],

  yesNo: (): SelectOption[] => [
    { value: 'yes', label: 'Yes' },
    { value: 'no', label: 'No' },
  ],
};

/**
 * Form builder class for fluent API
 */
export class FormBuilder<T extends z.ZodType> {
  private config: Partial<FormConfig<z.infer<T>>> = {
    sections: [],
  };

  constructor(private schema: T) {
    this.config.schema = schema as unknown as FormConfig<z.infer<T>>['schema'];
  }

  id(id: string): this {
    this.config.id = id;
    return this;
  }

  title(title: string): this {
    this.config.title = title;
    return this;
  }

  description(description: string): this {
    this.config.description = description;
    return this;
  }

  section(
    section: FormSection<z.infer<T>> | ((fields: typeof commonFields) => FormSection<z.infer<T>>),
  ): this {
    const resolved = typeof section === 'function' ? section(commonFields) : section;
    this.config.sections!.push(resolved);
    return this;
  }

  defaults(values: Partial<z.infer<T>>): this {
    this.config.defaultValues = values as z.infer<T>;
    return this;
  }

  mode(mode: 'create' | 'edit' | 'filter' | 'search'): this {
    this.config.mode = mode;
    return this;
  }

  build(): FormConfig<z.infer<T>> {
    if (!this.config.sections || this.config.sections.length === 0) {
      throw new Error('Form must have at least one section');
    }
    return this.config as FormConfig<z.infer<T>>;
  }

  static create<S extends z.ZodType>(schema: S): FormBuilder<S> {
    return new FormBuilder(schema);
  }
}

/**
 * Filter form builder
 */
export class FilterFormBuilder<T extends z.ZodType> {
  private sections: FormSection<z.infer<T>>[] = [];
  private _defaultValues?: Partial<z.infer<T>>;
  private _onClear?: () => void;

  constructor(private schema: T) {}

  addDateRange(startField: string, endField: string): this {
    this.sections.push({
      title: 'Date Range',
      fields: [
        { name: startField as any, label: 'Start Date', type: 'date', required: false },
        { name: endField as any, label: 'End Date', type: 'date', required: false },
      ],
      columns: 2,
    });
    return this;
  }

  addSelectField(
    name: string,
    label: string,
    options: SelectOption[],
    placeholder = `All ${label}s`,
  ): this {
    const existingSection = this.sections.find((s) => s.title === 'Filters');
    const field: FieldConfig<any> = {
      name,
      label,
      type: 'select',
      required: false,
      options,
      placeholder,
    };

    if (existingSection) {
      existingSection.fields.push(field);
      existingSection.columns = Math.min(existingSection.fields.length, 2);
    } else {
      this.sections.push({
        title: 'Filters',
        fields: [field],
        columns: 2,
      });
    }
    return this;
  }

  addSearchField(name: string, label: string, placeholder = 'Search...'): this {
    this.sections.push({
      fields: [
        {
          name: name as any,
          label,
          type: 'searchable-select',
          required: false,
          placeholder,
        },
      ],
    });
    return this;
  }

  addNumberRange(minField: string, maxField: string, label = 'Amount'): this {
    this.sections.push({
      title: `${label} Range`,
      fields: [
        {
          name: minField as any,
          label: `Min ${label}`,
          type: 'number',
          required: false,
          placeholder: '0',
        },
        {
          name: maxField as any,
          label: `Max ${label}`,
          type: 'number',
          required: false,
          placeholder: '0',
        },
      ],
      columns: 2,
    });
    return this;
  }

  addCheckboxGroup(name: string, label: string, options: SelectOption[]): this {
    this.sections.push({
      title: label,
      fields: [
        {
          name: name as any,
          label: '',
          type: 'multiselect',
          required: false,
          options,
        },
      ],
    });
    return this;
  }

  defaultValues(values: Partial<z.infer<T>>): this {
    this._defaultValues = values;
    return this;
  }

  onClear(callback: () => void): this {
    this._onClear = callback;
    return this;
  }

  build(): FilterConfig<z.infer<T>> {
    return {
      title: 'Filters',
      description: 'Apply filters to narrow down results',
      sections: this.sections,
      schema: this.schema as unknown as FilterConfig<z.infer<T>>['schema'],
      defaultValues: this._defaultValues as z.infer<T>,
      mode: 'filter',
      onClear: this._onClear,
      showClearButton: true,
      applyButtonLabel: 'Apply',
      clearButtonLabel: 'Clear All',
    };
  }

  static create<S extends z.ZodType>(schema: S): FilterFormBuilder<S> {
    return new FilterFormBuilder(schema);
  }
}

/**
 * Search form builder
 */
export class SearchFormBuilder<T extends z.ZodType> {
  private sections: FormSection<z.infer<T>>[] = [];
  private _defaultValues?: Partial<z.infer<T>>;
  private _debounceMs = 300;
  private _onSearch?: (data: z.infer<T>) => void;
  private _clearOnSubmit = false;

  constructor(private schema: T) {}

  addSearchField(name: string, label: string, placeholder = 'Search...'): this {
    this.sections.push({
      fields: [
        {
          name: name as any,
          label,
          type: 'search',
          required: false,
          placeholder,
        },
      ],
    });
    return this;
  }

  addFilterFields(
    fields: Array<{
      name: string;
      label: string;
      type: 'select' | 'searchable-select' | 'multiselect';
      options: SelectOption[];
      placeholder?: string;
    }>,
  ): this {
    this.sections.push({
      fields: fields.map((f) => ({
        name: f.name as any,
        label: f.label,
        type: f.type,
        required: false,
        options: f.options,
        placeholder: f.placeholder || `Select ${f.label}`,
      })),
      columns: Math.min(fields.length, 3),
    });
    return this;
  }

  addDateRange(startField: string, endField: string): this {
    this.sections.push({
      fields: [
        { name: startField as any, label: 'From', type: 'date', required: false },
        { name: endField as any, label: 'To', type: 'date', required: false },
      ],
      columns: 2,
    });
    return this;
  }

  debounce(ms: number): this {
    this._debounceMs = ms;
    return this;
  }

  onSearch(callback: (data: z.infer<T>) => void): this {
    this._onSearch = callback;
    return this;
  }

  clearOnSubmit(clear = true): this {
    this._clearOnSubmit = clear;
    return this;
  }

  defaultValues(values: Partial<z.infer<T>>): this {
    this._defaultValues = values;
    return this;
  }

  build(): SearchConfig<z.infer<T>> {
    return {
      title: 'Search',
      sections: this.sections,
      schema: this.schema as unknown as SearchConfig<z.infer<T>>['schema'],
      defaultValues: this._defaultValues as z.infer<T>,
      mode: 'search',
      debounceMs: this._debounceMs,
      onSearch: this._onSearch,
      clearOnSubmit: this._clearOnSubmit,
    };
  }

  static create<S extends z.ZodType>(schema: S): SearchFormBuilder<S> {
    return new SearchFormBuilder(schema);
  }
}

/**
 * Helper to create password confirmation validator
 */
export function withPasswordConfirmation<T extends z.ZodObject<any>>(
  schema: T,
  passwordField = 'password',
  confirmField = 'confirmPassword',
) {
  return schema.refine((data) => data[passwordField] === data[confirmField], {
    message: "Passwords don't match",
    path: [confirmField],
  });
}

/**
 * Helper to create conditional required validator
 */
export function conditionalRequired<T extends z.ZodObject<any>>(
  schema: T,
  conditionField: string,
  conditionValue: any,
  requiredField: string,
  message?: string,
) {
  return schema.refine(
    (data) => {
      if (data[conditionField] === conditionValue) {
        return data[requiredField] && String(data[requiredField]).length > 0;
      }
      return true;
    },
    {
      message: message || `${requiredField} is required`,
      path: [requiredField],
    },
  );
}

/**
 * Merge multiple partial form configs
 */
export function mergeFormConfigs<T extends Record<string, any>>(
  ...configs: Array<Partial<FormConfig<T>>>
): FormConfig<T> {
  const merged: FormConfig<T> = {
    sections: [],
    schema: z.object({}) as any,
    defaultValues: {},
  };

  for (const config of configs) {
    if (config.title) merged.title = config.title;
    if (config.description) merged.description = config.description;
    if (config.sections) merged.sections.push(...config.sections);
    if (config.defaultValues)
      merged.defaultValues = { ...merged.defaultValues, ...config.defaultValues };
    if (config.schema) merged.schema = config.schema;
    if (config.mode) merged.mode = config.mode;
  }

  return merged;
}
