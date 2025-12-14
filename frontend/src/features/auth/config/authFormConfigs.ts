import { z } from 'zod';
import { FormConfig } from '../../../lib/form/types';
import { FormBuilder, commonFields, validators, withPasswordConfirmation } from '../../../lib/form/formBuilder';

// Login Schema
export const loginSchema = z.object({
  email: validators.email(),
  password: validators.password(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const loginFormConfig: FormConfig<LoginFormData> = FormBuilder
  .create(loginSchema)
  .title('Welcome Back')
  .description('Sign in to your account to continue')
  .section({
    fields: [
      commonFields.email(),
      commonFields.password(),
    ],
  })
  .defaults({
    email: '',
    password: '',
  })
  .build();

// Register Schema
export const registerSchema = withPasswordConfirmation(
  z.object({
    firstName: validators.required('First name is required'),
    lastName: validators.required('Last name is required'),
    email: validators.email(),
    password: validators.password(),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
  })
);

export type RegisterFormData = z.infer<typeof registerSchema>;

export const registerFormConfig: FormConfig<RegisterFormData> = FormBuilder
  .create(registerSchema)
  .title('Create Account')
  .description('Sign up to start managing your finances')
  .section({
    fields: [
      commonFields.name({ name: 'firstName', label: 'First Name', placeholder: 'John' }),
      commonFields.name({ name: 'lastName', label: 'Last Name', placeholder: 'Doe' }),
    ],
    columns: 2,
  })
  .section({
    fields: [
      commonFields.email(),
    ],
  })
  .section({
    fields: [
      commonFields.password(),
      commonFields.confirmPassword(),
    ],
    columns: 2,
  })
  .defaults({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  .build();

// Forgot Password Schema
export const forgotPasswordSchema = z.object({
  email: validators.email(),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export const forgotPasswordFormConfig: FormConfig<ForgotPasswordFormData> = FormBuilder
  .create(forgotPasswordSchema)
  .title('Reset Password')
  .description('Enter your email to receive reset instructions')
  .section({
    fields: [
      commonFields.email(),
    ],
  })
  .defaults({
    email: '',
  })
  .build();

// Reset Password Schema
export const resetPasswordSchema = withPasswordConfirmation(
  z.object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[\d!@#$%^&*(),.?":{}|<>]/, 'Must contain a number or special character'),
    confirmPassword: z.string(),
  })
);

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export const resetPasswordFormConfig: FormConfig<ResetPasswordFormData> = FormBuilder
  .create(resetPasswordSchema)
  .title('Set New Password')
  .description('Create a strong password for your account')
  .section({
    fields: [
      commonFields.password({
        name: 'password',
        label: 'New Password',
        description: 'Min 8 chars, uppercase, lowercase, & number/special',
      }),
      commonFields.confirmPassword(),
    ],
  })
  .defaults({
    password: '',
    confirmPassword: '',
  })
  .build();
