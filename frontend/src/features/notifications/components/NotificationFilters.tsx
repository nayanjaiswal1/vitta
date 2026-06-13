import { Button } from '@/components/ui/button';

interface NotificationFiltersProps {
  filter: 'all' | 'unread';
  onFilterChange: (filter: 'all' | 'unread') => void;
  unreadCount: number | undefined;
}

export function NotificationFilters({
  filter,
  onFilterChange,
  unreadCount,
}: NotificationFiltersProps) {
  return (
    <div className="flex gap-2">
      <Button
        variant={filter === 'all' ? 'default' : 'ghost'}
        onClick={() => onFilterChange('all')}
      >
        All
      </Button>
      <Button
        variant={filter === 'unread' ? 'default' : 'ghost'}
        onClick={() => onFilterChange('unread')}
        className="flex items-center gap-2"
      >
        Unread
        {unreadCount && unreadCount > 0 && (
          <span className="inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-medium bg-destructive text-destructive-foreground">
            {unreadCount}
          </span>
        )}
      </Button>
    </div>
  );
}
