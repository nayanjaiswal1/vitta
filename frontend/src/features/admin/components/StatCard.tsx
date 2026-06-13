import { Card } from '@/design-system';
import type { AdminUser as User } from '@/types/auth.types';

interface StatCardProps {
  stat: {
    icon: any;
    color: 'primary' | 'success' | 'warning' | 'destructive' | 'info';
    label: string;
    getValue: (users: User[]) => number;
  };
  users: User[];
}

const colorMap = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  destructive: 'bg-destructive/10 text-destructive',
  info: 'bg-info/10 text-info',
};

export const StatCard = ({ stat, users }: StatCardProps) => {
  const Icon = stat.icon;
  return (
    <Card variant="default">
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${colorMap[stat.color]}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-2xl font-semibold text-foreground">{stat.getValue(users)}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        </div>
      </div>
    </Card>
  );
};
