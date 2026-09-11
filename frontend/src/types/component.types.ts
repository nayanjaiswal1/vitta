/**
 * Reusable Component Prop Types
 * Centralized type definitions for common component props across the application
 */

import type { ReactNode } from 'react';
import type { LinkProps as RouterLinkProps } from 'react-router-dom';

// ==================== Prefetch Link Types ====================

export type PrefetchVariant = 'none' | 'hover' | 'mount';

export interface PrefetchLinkProps extends Omit<
  RouterLinkProps,
  'onClick' | 'onMouseEnter' | 'onMouseLeave'
> {
  prefetch?: PrefetchVariant;
  prefetchQueryFn?: () => Promise<unknown>;
  prefetchQueryKey?: string | readonly unknown[];
  prefetchDelay?: number;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

// ==================== Quick Add Modal Types ====================

export interface QuickAddPersonModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'lend' | 'borrow' | 'group-expense';
}

// ==================== Statement Upload Types ====================

export type ProcessingMethod = 'auto' | 'regex' | 'ai';

export interface UploadState {
  file: File | null;
  password: string;
  rememberPassword: boolean;
  status:
    | 'idle'
    | 'uploading'
    | 'queued'
    | 'processing'
    | 'password_required'
    | 'wrong_account'
    | 'success'
    | 'error';
  result?: Record<string, unknown>;
  error?: Error | { message: string };
  processingMethod: ProcessingMethod;
  jobId?: string | null;
}

export interface StatementUploadProps {
  accountId: string;
  accountName: string;
  onSuccess?: (result: Record<string, unknown>) => void;
  initialFile?: File | null;
}

// ==================== Generic Modal Types ====================

export interface GenericModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
  className?: string;
}

// ==================== Loading States ====================

export interface LoadingState {
  isLoading: boolean;
  error?: string | null;
}

export interface AsyncState<T> extends LoadingState {
  data?: T;
}

// ==================== Common Button Variants ====================

export type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success'
  | 'info';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
}
