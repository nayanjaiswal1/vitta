import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NotificationHeaderProps {
  unreadCount: number | undefined;
  onMarkAllRead: () => void;
  isMarkingAllRead: boolean;
}

export function NotificationHeader({
  unreadCount,
  onMarkAllRead,
  isMarkingAllRead,
}: NotificationHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      {unreadCount && unreadCount > 0 && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Unread:</span>
          <span className="inline-flex items-center justify-center rounded-full bg-destructive px-2.5 py-0.5 text-xs font-medium text-destructive-foreground">
            {unreadCount}
          </span>
        </div>
      )}
      {unreadCount && unreadCount > 0 && (
        <Button
          onClick={onMarkAllRead}
          disabled={isMarkingAllRead}
          variant="outline"
        >
          <Check className="h-4 w-4" />
          Mark All Read
        </Button>
      )}
    </div>
  );
}
