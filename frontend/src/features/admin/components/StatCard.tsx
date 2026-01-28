import { User } from '../types';

interface StatCardProps {
  stat: {
    icon: any;
    color: string;
    label: string;
    getValue: (users: User[]) => number;
  };
  users: User[];
}

export const StatCard = ({ stat, users }: StatCardProps) => {
  const Icon = stat.icon;
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 bg-${stat.color}-50 rounded-lg`}>
          <Icon className={`w-4 h-4 text-${stat.color}-600`} />
        </div>
        <div>
          <p className="text-2xl font-semibold text-gray-900">{stat.getValue(users)}</p>
          <p className="text-xs text-gray-500">{stat.label}</p>
        </div>
      </div>
    </div>
  );
};
