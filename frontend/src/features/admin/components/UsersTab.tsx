import { useState } from 'react';
import { Search, RefreshCw, Edit, DollarSign, Ban, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system';
import type { AdminUser as User } from '@/types/auth.types';
import type { UsersTabProps } from '@/types/admin.types';
import { TIER_CONFIG } from '../config/constants';
import { ActionButton } from './ActionButton';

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
          <Input
            aria-label="Search users"
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant="outline"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-users'] })}
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Table compact className="w-full text-sm">
          <TableHeader>
            <TableRow className="border-b border-border">
              {['User', 'Email', 'Role', 'Tier', 'Joined', 'Actions'].map((header) => (
                <TableHead
                  key={header}
                  className={`text-left py-2 px-3 font-medium text-foreground ${header === 'Actions' ? 'text-right' : ''}`}
                >
                  {header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No users found
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user: User) => {
                const tierConfig = TIER_CONFIG[user.subscriptionTier];
                const TierIcon = tierConfig.icon;
                return (
                  <TableRow key={user.id} className="hover:bg-muted/50">
                    <TableCell className="py-3 px-3">
                      <p className="font-medium text-foreground">
                        {user.firstName} {user.lastName}
                      </p>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-muted-foreground">{user.email}</TableCell>
                    <TableCell className="py-3 px-3">
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded border bg-muted text-muted-foreground border-border">
                        {user.role}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border ${tierConfig.color}`}
                      >
                        <TierIcon className="w-3 h-3" />
                        {user.subscriptionTier}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="py-3 px-3">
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
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous page"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next page"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};
