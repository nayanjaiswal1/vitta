import { useState } from 'react';
import { Search, RefreshCw, Edit, DollarSign, Ban, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { AdminUser as User } from '../types';
import { TIER_CONFIG } from '../config/constants';
import { ActionButton } from './ActionButton';

interface UsersTabProps {
  users: User[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onEditUser: (user: User) => void;
  onEditSubscription: (user: User) => void;
  onSuspendUser: (userId: string, suspend: boolean) => void;
}

export const UsersTab = ({
  users,
  loading,
  page,
  totalPages,
  onPageChange,
  onEditUser,
  onEditSubscription,
  onSuspendUser,
}: UsersTabProps) => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredUsers = Array.isArray(users)
    ? users.filter(
        (user: User) =>
          user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.lastName?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : [];

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-input focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-users'] })}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-foreground bg-card border border-border rounded-button hover:bg-muted"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {['User', 'Email', 'Role', 'Tier', 'Joined', 'Actions'].map((header) => (
                <th
                  key={header}
                  className={`text-left py-2 px-3 font-medium text-foreground ${header === 'Actions' ? 'text-right' : ''}`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                  Loading...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                  No users found
                </td>
              </tr>
            ) : (
              filteredUsers.map((user: User) => {
                const tierConfig = TIER_CONFIG[user.subscriptionTier];
                const TierIcon = tierConfig.icon;
                return (
                  <tr key={user.id} className="hover:bg-muted/50">
                    <td className="py-3 px-3">
                      <p className="font-medium text-foreground">
                        {user.firstName} {user.lastName}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-muted-foreground">{user.email}</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded border bg-muted text-muted-foreground border-border">
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border ${tierConfig.color}`}
                      >
                        <TierIcon className="w-3 h-3" />
                        {user.subscriptionTier}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex justify-end gap-1">
                        <ActionButton
                          onClick={() => onEditUser(user)}
                          icon={Edit}
                          color="blue"
                          title="Edit User"
                        />
                        <ActionButton
                          onClick={() => onEditSubscription(user)}
                          icon={DollarSign}
                          color="green"
                          title="Edit Subscription"
                        />
                        <ActionButton
                          onClick={() => onSuspendUser(user.id, true)}
                          icon={Ban}
                          color="red"
                          title="Suspend"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            className="p-1.5 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="p-1.5 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
