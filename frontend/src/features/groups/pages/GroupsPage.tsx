import { useState } from 'react';
import { Plus, Users, DollarSign, TrendingUp, ArrowRight } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import GroupModal from '../components/GroupModal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, QueryBoundary } from '@/design-system';
import { useCurrency } from '@/hooks/useCurrency';
import { useGroups } from '../hooks/useGroups';
import { hasNoDataYet } from '@/lib/utils';

const createGroupPath = (pathname: string) =>
  pathname.includes('/shared-finance') ? '/shared-finance/groups' : '/groups';

export default function GroupsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { symbol } = useCurrency();
  const [searchTerm, setSearchTerm] = useState('');

  // Detect modal state from URL path
  const isNewModal =
    location.pathname === '/groups/new' || location.pathname === '/shared-finance/groups/new';
  const modalMode = isNewModal ? 'new' : null;

  const {
    data: allGroups,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGroups({ search: searchTerm || undefined });

  const goToGroups = () => navigate(createGroupPath(location.pathname));
  const goToNewGroup = () => navigate(`${createGroupPath(location.pathname)}/new`);

  const handleGroupClick = (groupId: string) => {
    navigate(`${createGroupPath(location.pathname)}/${groupId}`);
  };

  const handleCloseModal = () => goToGroups();

  const groupsData = Array.isArray(allGroups) ? allGroups : [];
  const hasNoGroups = hasNoDataYet(isLoading, Boolean(searchTerm), groupsData.length);

  return (
    <div className="space-y-6">
      {/* Page Header - hidden when there's nothing to search yet, so the empty state
          below is the only place offering to create the first group */}
      {!hasNoGroups && (
        <PageHeader
          showSearch={true}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search groups..."
          buttons={[
            {
              label: 'Create Group',
              icon: Plus,
              onClick: goToNewGroup,
              variant: 'primary' as const,
            },
          ]}
        />
      )}

      {/* Loading/Empty States */}
      <QueryBoundary
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        data={allGroups as any[]}
        onRetry={refetch}
        loadingVariant="skeleton"
        errorTitle="Failed to load groups"
        empty={{
          icon: Users,
          title: 'No groups yet',
          description: 'Create a group to start sharing expenses with others',
          action: { label: 'Create Your First Group', onClick: goToNewGroup },
        }}
      >
        {(groups) => (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(groups as any[]).map((group: any) => {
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
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-foreground">{group.name}</h3>
                        {group.splitwiseId && <Badge variant="info">Splitwise</Badge>}
                        {group.type === 'one_to_one' && <Badge variant="info">Person</Badge>}
                      </div>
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
      </QueryBoundary>

      {/* Modal */}
      <GroupModal
        isOpen={!!modalMode}
        onClose={handleCloseModal}
        onSuccess={(groupId) => navigate(`${createGroupPath(location.pathname)}/${groupId}`)}
      />
    </div>
  );
}
