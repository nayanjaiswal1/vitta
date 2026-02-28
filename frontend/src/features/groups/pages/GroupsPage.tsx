import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import { Plus, Users, DollarSign, TrendingUp, ArrowRight } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import GroupModal from '../components/GroupModal';
import { PageHeader } from '@/components/ui/PageHeader';
import { useCurrency } from '@/hooks/useCurrency';

export default function GroupsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { symbol } = useCurrency();
  const [searchTerm, setSearchTerm] = useState('');

  // Detect modal state from URL path
  const isNewModal =
    location.pathname === '/groups/new' || location.pathname === '/shared-finance/groups/new';
  const modalMode = isNewModal ? 'new' : null;

  const { data: allGroups, isLoading } = useQuery({
    queryKey: ['groups'],
    queryFn: groupsApi.getAll,
  });

  // Filter groups based on search
  const groups = useMemo(() => {
    if (!allGroups || !Array.isArray(allGroups)) return [];

    let filtered = allGroups;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (group: any) =>
          group.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          group.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    return filtered;
  }, [allGroups, searchTerm]);

  const handleGroupClick = (groupId: string) => {
    // Use new route structure
    const basePath = location.pathname.includes('/shared-finance')
      ? '/shared-finance/groups'
      : '/groups';
    navigate(`${basePath}/${groupId}`);
  };

  const handleCloseModal = () => {
    // Return to correct base path
    const basePath = location.pathname.includes('/shared-finance')
      ? '/shared-finance/groups'
      : '/groups';
    navigate(basePath);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Shared Finance', href: '/shared-finance' },
          { label: 'Groups' },
        ]}
        showSearch={true}
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search groups..."
        buttons={[
          {
            label: 'Create Group',
            icon: Plus,
            onClick: () => {
              const basePath = location.pathname.includes('/shared-finance')
                ? '/shared-finance/groups'
                : '/groups';
              navigate(`${basePath}/new`);
            },
            variant: 'primary' as const,
          },
        ]}
      />

      {/* Loading/Empty States */}
      {isLoading ? (
        <div className="rounded-lg bg-card border border-border p-12 text-center shadow">
          <p className="text-muted-foreground">Loading groups...</p>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-lg bg-card border border-border p-12 text-center shadow">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-lg font-medium text-foreground">No groups yet</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Create a group to start sharing expenses with others
          </p>
          <button
            onClick={() => {
              const basePath = location.pathname.includes('/shared-finance')
                ? '/shared-finance/groups'
                : '/groups';
              navigate(`${basePath}/new`);
            }}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Create Your First Group
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group: any) => {
            const totalMembers = group.members?.length || 0;
            const totalExpenses = group.totalExpenses || 0;
            const yourBalance = group.yourBalance || 0;

            return (
              <div
                key={group.id}
                onClick={() => handleGroupClick(group.id)}
                className="cursor-pointer rounded-lg bg-card border border-border p-6 shadow transition-all hover:shadow-card-hover hover:border-primary/50"
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-foreground">{group.name}</h3>
                    {group.description && (
                      <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
                    )}
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground" />
                </div>

                {/* Stats */}
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                      <Users className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{totalMembers} members</p>
                      <p className="text-xs text-muted-foreground">In this group</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-sm">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/10">
                      <DollarSign className="h-4 w-4 text-success" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {symbol()}
                        {Number(totalExpenses).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">Total expenses</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-sm">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        yourBalance >= 0 ? 'bg-success/10' : 'bg-destructive/10'
                      }`}
                    >
                      <TrendingUp
                        className={`h-4 w-4 ${
                          yourBalance >= 0 ? 'text-success' : 'text-destructive'
                        }`}
                      />
                    </div>
                    <div>
                      <p
                        className={`font-medium ${
                          yourBalance >= 0 ? 'text-success' : 'text-destructive'
                        }`}
                      >
                        {yourBalance >= 0 ? 'You are owed' : 'You owe'} {symbol()}
                        {Math.abs(yourBalance).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">Your balance</p>
                    </div>
                  </div>
                </div>

                {/* Created date */}
                <div className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                  Created {new Date(group.createdAt).toLocaleDateString()}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <GroupModal
        isOpen={!!modalMode}
        onClose={handleCloseModal}
        onSuccess={(groupId) => {
          const basePath = location.pathname.includes('/shared-finance')
            ? '/shared-finance/groups'
            : '/groups';
          navigate(`${basePath}/${groupId}`);
        }}
      />
    </div>
  );
}
