import React from 'react';
import { Activity, TrendingUp, Calendar, BarChart3 } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  trend?: {
    value: string;
    isPositive: boolean;
  };
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, trend }) => (
  <div className="bg-card rounded-lg p-6 shadow-card border border-border">
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <p className="text-sm font-medium text-muted-foreground mb-1">{label}</p>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        {trend && (
          <p
            className={`text-xs mt-1 ${trend.isPositive ? 'text-success' : 'text-muted-foreground'}`}
          >
            {trend.value}
          </p>
        )}
      </div>
      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="w-6 h-6 text-primary" />
      </div>
    </div>
  </div>
);

interface ActivityStatisticsProps {
  statistics: {
    total: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
    byAction: { action: string; count: number }[];
    byEntity: { entityType: string; count: number }[];
  } | null;
  isLoading?: boolean;
}

export const ActivityStatistics: React.FC<ActivityStatisticsProps> = ({
  statistics,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-card rounded-lg p-6 shadow-card border border-border animate-pulse"
          >
            <div className="h-4 bg-muted rounded w-20 mb-2"></div>
            <div className="h-8 bg-muted rounded w-16"></div>
          </div>
        ))}
      </div>
    );
  }

  if (!statistics) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Activities"
          value={statistics.total.toLocaleString()}
          icon={Activity}
        />
        <StatCard
          label="Today"
          value={statistics.today.toLocaleString()}
          icon={Calendar}
          trend={{
            value: `${statistics.today} actions`,
            isPositive: statistics.today > 0,
          }}
        />
        <StatCard
          label="This Week"
          value={statistics.thisWeek.toLocaleString()}
          icon={TrendingUp}
        />
        <StatCard
          label="This Month"
          value={statistics.thisMonth.toLocaleString()}
          icon={BarChart3}
        />
      </div>

      {/* Breakdown by Action & Entity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* By Action */}
        <div className="bg-card rounded-lg p-6 shadow-card border border-border">
          <h3 className="text-sm font-semibold text-foreground mb-4">By Action Type</h3>
          <div className="space-y-3">
            {statistics.byAction.slice(0, 5).map((item) => (
              <div key={item.action} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground capitalize">{item.action}</span>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-2 bg-muted/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary/100 rounded-full"
                      style={{
                        width: `${(item.count / statistics.total) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-foreground w-12 text-right">
                    {item.count}
                  </span>
                </div>
              </div>
            ))}
            {statistics.byAction.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No actions yet</p>
            )}
          </div>
        </div>

        {/* By Entity Type */}
        <div className="bg-card rounded-lg p-6 shadow-card border border-border">
          <h3 className="text-sm font-semibold text-foreground mb-4">By Entity Type</h3>
          <div className="space-y-3">
            {statistics.byEntity.slice(0, 5).map((item) => (
              <div key={item.entityType} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{item.entityType}</span>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-2 bg-muted/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-success rounded-full"
                      style={{
                        width: `${(item.count / statistics.total) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-foreground w-12 text-right">
                    {item.count}
                  </span>
                </div>
              </div>
            ))}
            {statistics.byEntity.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No entities yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
