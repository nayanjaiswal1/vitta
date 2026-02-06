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
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-users'] })}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {['User', 'Email', 'Role', 'Tier', 'Joined', 'Actions'].map((header) => (
                <th
                  key={header}
                  className={`text-left py-2 px-3 font-medium text-gray-700 ${header === 'Actions' ? 'text-right' : ''}`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-500">
                  No users found
                </td>
              </tr>
            ) : (
              filteredUsers.map((user: User) => {
                const tierConfig = TIER_CONFIG[user.subscriptionTier];
                const TierIcon = tierConfig.icon;
                return (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="py-3 px-3">
                      <p className="font-medium text-gray-900">
                        {user.firstName} {user.lastName}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-gray-600">{user.email}</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded border bg-gray-50 text-gray-600 border-gray-200">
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
                    <td className="py-3 px-3 text-gray-600">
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
          <span className="text-sm text-gray-600">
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
