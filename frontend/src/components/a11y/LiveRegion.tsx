import { ReactNode, useEffect, useState } from 'react';
import { ARIA_LIVE } from '@/config/accessibility';
import type {
  LiveRegionProps,
  AlertRegionProps,
  StatusRegionProps,
} from '@/types/a11y.types';

/**
 * LiveRegion component
 * ARIA live region for announcing dynamic content to screen readers
 * Implements WCAG 2.1 AA Success Criterion 4.1.3 (Status Messages)
 */
export function LiveRegion({
  children,
  message,
  politeness = ARIA_LIVE.POLITE,
  role = 'status',
  atomic = true,
  relevant = 'additions',
  visible = false,
  className = '',
  clearAfter,
}: LiveRegionProps) {
  const [content, setContent] = useState<ReactNode>(children || message);

  useEffect(() => {
    setContent(children || message);

    if (clearAfter && (children || message)) {
      const timeout = setTimeout(() => {
        setContent('');
      }, clearAfter);

      return () => clearTimeout(timeout);
    }
  }, [children, message, clearAfter]);

  const baseClasses = visible ? '' : 'sr-only';

  return (
    <div
      role={role}
      aria-live={politeness}
      aria-atomic={atomic}
      aria-relevant={relevant}
      className={`${baseClasses} ${className}`}
    >
      {content}
    </div>
  );
}

export function AlertRegion({
  children,
  message,
  visible = false,
  className = '',
  clearAfter = 5000,
}: AlertRegionProps) {
  return (
    <LiveRegion
      message={message}
      politeness="assertive"
      role="alert"
      visible={visible}
      className={className}
      clearAfter={clearAfter}
    >
      {children}
    </LiveRegion>
  );
}

export function StatusRegion({
  children,
  message,
  visible = false,
  className = '',
  clearAfter = 3000,
}: StatusRegionProps) {
  return (
    <LiveRegion
      message={message}
      politeness="polite"
      role="status"
      visible={visible}
      className={className}
      clearAfter={clearAfter}
    >
      {children}
    </LiveRegion>
  );
}
