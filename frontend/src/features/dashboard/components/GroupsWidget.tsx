import { Users, ArrowRight } from 'lucide-react';

interface GroupData {
  data: any[];
}

interface GroupsWidgetProps {
  groups: GroupData | undefined;
  onClick: () => void;
}

export function GroupsWidget({ groups, onClick }: GroupsWidgetProps) {
  if (!groups?.data || groups.data.length === 0) return null;

  return (
    <div
      onClick={onClick}
      className="cursor-pointer rounded-lg bg-card p-6 shadow border border-border transition-shadow hover:shadow-card-hover"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Groups</h2>
        <ArrowRight className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="mt-4">
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-primary" />
          <div>
            <p className="font-semibold text-foreground">{groups.data.length} Groups</p>
            <p className="text-sm text-muted-foreground">Active expense sharing</p>
          </div>
        </div>
      </div>
    </div>
  );
}
