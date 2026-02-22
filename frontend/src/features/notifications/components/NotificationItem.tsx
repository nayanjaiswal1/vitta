import { Check, Trash2 } from 'lucide-react';
import { getNotificationIcon, getNotificationCardClass } from '../utils/notificationHelpers';
import { Card } from '@/design-system/components/Card/Card';
import { Badge } from '@/design-system/components/Badge/Badge';
import { Button } from '@/design-system/components/Button/Button';
import { cn } from '@/design-system/utils/cn';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationItemProps {
  notification: Notification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  isMarkingRead: boolean;
  isDeleting: boolean;
}

export function NotificationItem({
  notification,
  onMarkRead,
  onDelete,
  isMarkingRead,
  isDeleting,
}: NotificationItemProps) {
  return (
    <Card
      variant="default"
      className={cn(
        'flex items-start gap-4 p-4 transition-colors',
        getNotificationCardClass(notification.type, notification.isRead),
      )}
    >
      {/* Icon */}
      <div className="flex-shrink-0 pt-1">{getNotificationIcon(notification.type)}</div>

      {/* Content */}
      <div className="flex-1">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-foreground">
              {notification.title}
              {!notification.isRead && (
                <Badge variant="info" className="ml-2 h-2 w-2 p-0 rounded-full" />
              )}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {new Date(notification.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-shrink-0 gap-2">
        {!notification.isRead && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onMarkRead(notification.id)}
            disabled={isMarkingRead}
            title="Mark as read"
          >
            <Check className="h-5 w-5" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onDelete(notification.id)}
          disabled={isDeleting}
          className="hover:bg-destructive/10 hover:text-destructive"
          title="Delete"
        >
          <Trash2 className="h-5 w-5" />
        </Button>
      </div>
    </Card>
  );
}
