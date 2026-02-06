import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '@services/api';
import { useState } from 'react';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { NotificationFilters } from '../components/NotificationFilters';
import { WebSocketStatus } from '../components/WebSocketStatus';
import { NotificationsList } from '../components/NotificationsList';
import { NotificationTypesInfo } from '../components/NotificationTypesInfo';
import { API_CONFIG } from '@/config/api.config';
import { Check } from 'lucide-react';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: () => notificationsApi.getAll(filter === 'unread' ? { isRead: false } : undefined),
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const { data: unreadCount } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: notificationsApi.getUnreadCount,
    refetchInterval: 30000,
  });

  const markReadMutation = useMutation({
    mutationFn: notificationsApi.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: notificationsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const handleMarkRead = async (id: string) => {
    await markReadMutation.mutateAsync(id);
  };

  const handleMarkAllRead = async () => {
    confirm({
      title: 'Mark All as Read',
      message: 'Mark all notifications as read?',
      variant: 'info',
      confirmLabel: 'Mark All Read',
      onConfirm: async () => {
        await markAllReadMutation.mutateAsync();
      },
    });
  };

  const handleDelete = async (id: string) => {
    confirm({
      title: 'Delete Notification',
      message: 'Delete this notification?',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(id);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Notifications' }]}
        buttons={
          unreadCount?.count && unreadCount.count > 0
            ? [
                {
                  label: 'Mark All Read',
                  icon: Check,
                  onClick: handleMarkAllRead,
                  variant: 'secondary' as const,
                  disabled: markAllReadMutation.isPending,
                },
              ]
            : []
        }
        customContent={
          unreadCount?.count && unreadCount.count > 0 ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Unread:</span>
              <span className="inline-flex items-center justify-center rounded-full bg-destructive px-2.5 py-0.5 text-xs font-medium text-destructive-foreground">
                {unreadCount.count}
              </span>
            </div>
          ) : null
        }
      />

      {/* Filters */}
      <NotificationFilters
        filter={filter}
        onFilterChange={setFilter}
        unreadCount={unreadCount?.count}
      />

      {/* WebSocket Status - Only show if WebSocket is enabled */}
      {API_CONFIG.websocket.enabled && <WebSocketStatus />}

      {/* Notifications List */}
      <NotificationsList
        notifications={notifications?.notifications}
        isLoading={isLoading}
        filter={filter}
        onMarkRead={handleMarkRead}
        onDelete={handleDelete}
        isMarkingRead={markReadMutation.isPending}
        isDeleting={deleteMutation.isPending}
      />

      {/* Info Card */}
      <NotificationTypesInfo />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
