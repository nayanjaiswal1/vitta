/**
 * Form configuration builder utility
 * Provides helpers to create form configs with less boilerplate
 */

import { z } from 'zod';
import { FormConfig, FieldConfig, FormSection } from './types';

/**
 * Common field validators
 */
export const validators = {
  email: () => z.string().email('Invalid email address'),
  password: (minLength = 6) =>
    z.string().min(minLength, `Password must be at least ${minLength} characters`),
  required: (message = 'This field is required') => z.string().min(1, message),
  optional: () => z.string().optional(),
  number: (message = 'Must be a valid number') => z.number({ invalid_type_error: message }),
  positiveNumber: (message = 'Must be a positive number') => z.number().positive(message),
  date: () => z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date'),
  url: () => z.string().url('Invalid URL'),
  phone: () =>
    z
      .string()
      .regex(/^\+?[\d\s\-()]+$/, 'Invalid phone number')
      .optional(),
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

  date: (overrides?: Partial<FieldConfig<any>>): FieldConfig<any> => ({
    name: 'date',
    label: 'Date',
    type: 'date',
    required: true,
    ...overrides,
  }),

  category: (
    categories: Array<{ label: string; value: string }>,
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

  account: (
    accounts: Array<{ label: string; value: string }>,
    overrides?: Partial<FieldConfig<any>>,
  ): FieldConfig<any> => ({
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
};

/**
 * Form builder class for fluent API
 */
export class FormBuilder<T extends z.ZodType> {
  private config: Partial<FormConfig<z.infer<T>>> = {
    sections: [],
  };

  constructor(private schema: T) {
    this.config.schema = schema;
  }

  /**
   * Set form title
   */
  title(title: string): this {
    this.config.title = title;
    return this;
  }

  /**
   * Set form description
   */
  description(description: string): this {
    this.config.description = description;
    return this;
  }

  /**
   * Add a section to the form
   */
  section(
    config: FormSection<z.infer<T>> | ((fields: typeof commonFields) => FormSection<z.infer<T>>),
  ): this {
    const section = typeof config === 'function' ? config(commonFields) : config;
    this.config.sections!.push(section);
    return this;
  }

  /**
   * Set default values
   */
  defaults(values: Partial<z.infer<T>>): this {
    this.config.defaultValues = values as z.infer<T>;
    return this;
  }

  /**
   * Build the final config
   */
  build(): FormConfig<z.infer<T>> {
    if (!this.config.sections || this.config.sections.length === 0) {
      throw new Error('Form must have at least one section');
    }
    return this.config as FormConfig<z.infer<T>>;
  }

  /**
   * Static factory method
   */
  static create<S extends z.ZodType>(schema: S): FormBuilder<S> {
    return new FormBuilder(schema);
  }
}

/**
 * Helper to create a simple single-section form
 */
export function createSimpleForm<T extends z.ZodType>(
  schema: T,
  fields: FieldConfig<z.infer<T>>[],
  options?: {
    title?: string;
    description?: string;
    defaults?: Partial<z.infer<T>>;
    columns?: number;
  },
): FormConfig<z.infer<T>> {
  return {
    title: options?.title,
    description: options?.description,
    sections: [
      {
        fields,
        columns: options?.columns,
      },
    ],
    schema,
    defaultValues: options?.defaults as z.infer<T>,
  };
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
 * Helper to create conditional field validator
 */
export function conditionalField<T extends z.ZodType>(
  condition: (data: any) => boolean,
  schema: T,
  optional: z.ZodType = z.string().optional(),
) {
  return z.union([schema, optional]).refine(
    (val) => {
      // Logic for conditional validation can be enhanced
      return true;
    },
    { message: 'Invalid value' },
  );
}
