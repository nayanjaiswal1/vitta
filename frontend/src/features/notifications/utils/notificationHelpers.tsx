import { CheckCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import type { BadgeProps } from '@/design-system/components/Badge/Badge';

type NotificationVariant = 'success' | 'warning' | 'error' | 'info';

export function getNotificationIcon(type: string) {
  const iconClass = 'h-6 w-6';

  switch (type) {
    case 'success':
      return <CheckCircle className={cn(iconClass, 'text-success')} />;
    case 'warning':
      return <AlertCircle className={cn(iconClass, 'text-warning')} />;
    case 'error':
      return <AlertCircle className={cn(iconClass, 'text-destructive')} />;
    case 'info':
    default:
      return <Info className={cn(iconClass, 'text-info')} />;
  }
}

export function getNotificationVariant(type: string): BadgeProps['variant'] {
  switch (type) {
    case 'success':
      return 'success';
    case 'warning':
      return 'warning';
    case 'error':
      return 'destructive';
    case 'info':
    default:
      return 'info';
  }
}

export function getNotificationCardClass(type: string, isRead: boolean): string {
  if (isRead) return 'bg-card';

  switch (type) {
    case 'success':
      return 'bg-success/5';
    case 'warning':
      return 'bg-warning/5';
    case 'error':
      return 'bg-destructive/5';
    case 'info':
    default:
      return 'bg-info/5';
  }
}
