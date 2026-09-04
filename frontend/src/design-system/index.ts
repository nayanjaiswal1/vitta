/**
 * Design system — the single import surface for shared UI.
 *
 *   import { Button, Card, Badge } from '@/design-system';
 *
 * Components themselves live in `@/components/ui`. This file is only a
 * re-export, deliberately: it used to be a tree of one-line barrel folders
 * plus a second, diverging copy of Card/Badge/Alert, so the same `<Badge>`
 * rendered two different styles depending on which path a file imported.
 * Design tokens are not here either — they are CSS variables in
 * `src/styles/index.css`, surfaced through `tailwind.config.js`.
 */

export * from '@components/ui/alert';
export * from '@components/ui/alert-dialog';
export * from '@components/ui/avatar';
export * from '@components/ui/badge';
export * from '@components/ui/button';
export * from '@components/ui/calendar';
export * from '@components/ui/card';
export * from '@components/ui/checkbox';
export * from '@components/ui/dialog';
export * from '@components/ui/dropdown-menu';
export * from '@components/ui/input';
export * from '@components/ui/label';
export * from '@components/ui/popover';
export * from '@components/ui/progress';
export * from '@components/ui/radio-group';
export * from '@components/ui/scroll-area';
export * from '@components/ui/select';
export * from '@components/ui/skeleton';
export * from '@components/ui/switch';
export * from '@components/ui/table';
export * from '@components/ui/tabs';
export * from '@components/ui/textarea';
export * from '@components/ui/tooltip';

export * from '@components/ui/ElegantTable';
export * from '@components/ui/EmptyState';
export * from '@components/ui/LoadingSpinner';
export { default as Modal } from '@components/ui/Modal';
export type { ModalProps } from '@components/ui/Modal';
export * from '@components/ui/QueryBoundary';

export { cn } from '@/lib/utils';
