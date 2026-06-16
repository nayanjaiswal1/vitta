import { Bell } from 'lucide-react';
import type { Notification } from '@/types';
import { NotificationItem } from './NotificationItem';
import { QueryBoundary } from '@/design-system';

interface NotificationsListProps {
  notifications: Notification[] | undefined;
  isLoading: boolean;
  filter: 'all' | 'unread';
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  isMarkingRead: boolean;
  isDeleting: boolean;
}

export function NotificationsList({
  notifications,
  isLoading,
  filter,
  onMarkRead,
  onDelete,
  isMarkingRead,
  isDeleting,
}: NotificationsListProps) {
  return (
    <QueryBoundary
      isLoading={isLoading}
      data={notifications}
      loadingMessage="Loading notifications..."
      empty={{
        icon: Bell,
        title: filter === 'unread' ? 'No unread notifications' : 'No notifications yet',
        description:
          filter === 'unread'
            ? "You're all caught up!"
            : "You'll see notifications here when you have activity",
      }}
    >
      {(list) => (
        <div className="space-y-3">
          {list.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onMarkRead={onMarkRead}
              onDelete={onDelete}
              isMarkingRead={isMarkingRead}
              isDeleting={isDeleting}
            />
          ))}
        </div>
      )}
    </QueryBoundary>
  );
}
