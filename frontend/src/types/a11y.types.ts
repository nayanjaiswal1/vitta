/**
 * Accessibility Component Types
 * Centralized types for accessible components like LiveRegion, SkipNav, etc.
 */

import type { JSX, ReactNode } from 'react';

// ==================== Live Region Types ====================

export type PolitenessLevel = 'polite' | 'assertive' | 'off';

export type AriaRole = 'status' | 'alert' | 'log' | 'timer';

export interface LiveRegionProps {
  children?: ReactNode;
  message?: string;
  politeness?: PolitenessLevel;
  role?: AriaRole;
  atomic?: boolean;
  relevant?: 'additions' | 'removals' | 'text' | 'all';
  visible?: boolean;
  className?: string;
  clearAfter?: number;
}

export interface AlertRegionProps {
  children?: ReactNode;
  message?: string;
  visible?: boolean;
  className?: string;
  clearAfter?: number;
}

export interface StatusRegionProps {
  children?: ReactNode;
  message?: string;
  visible?: boolean;
  className?: string;
  clearAfter?: number;
}

// ==================== Focus Trap Types ====================

export interface FocusTrapProps {
  children: ReactNode;
  onEscape?: () => void;
  className?: string;
  enabled?: boolean;
}

// ==================== Visually Hidden Types ====================

export interface VisuallyHiddenProps {
  children: ReactNode;
  as?: keyof JSX.IntrinsicElements;
  className?: string;
}

// ==================== Skip Navigation Types ====================

export interface SkipNavProps {
  targetId?: string;
  className?: string;
  label?: string;
}
