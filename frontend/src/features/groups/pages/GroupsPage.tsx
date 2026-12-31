import { useState } from 'react';
import { Plus, Users, TrendingUp, ArrowRight } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import GroupModal from '../components/GroupModal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge, QueryBoundary } from '@/design-system';
import { useCurrency } from '@/hooks/useCurrency';
import { useGroups } from '../hooks/useGroups';
import { hasNoDataYet } from '@/lib/utils';
import { useAuthStore } from '@stores/authStore';
import {
  balanceText,
  balanceTone as toneFor,
  isPersonGroup,
  myBalance,
  useSharedFinanceBreadcrumb,
} from '../utils/groupMembers';

const createGroupPath = (pathname: string) =>
  pathname.includes('/shared-finance') ? '/shared-finance/groups' : '/groups';

export default function GroupsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { formatLocale } = useCurrency();
  const currentUserId = useAuthStore((state) => state.user?.id);
  useSharedFinanceBreadcrumb();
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
          searchPlaceholder="Search people and groups..."
          buttons={[
            {
              label: 'Add',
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
          title: 'No one here yet',
          description: 'Add a person to track money between you, or a group to split expenses',
          action: { label: 'Add person or group', onClick: goToNewGroup },
        }}
      >
        {(groups) => (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(groups as any[]).map((group: any) => {
              const person = isPersonGroup(group);
              const totalMembers = group.members?.length || 0;
              const yourBalance = myBalance(group.members, currentUserId);
              const balanceTone = toneFor(yourBalance);

              return (
                <div
                  key={group.id}
                  className="relative rounded-lg bg-card border border-border p-6 shadow transition-all hover:shadow-card-hover hover:border-primary/50"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-foreground">
                          <Link
                            to={`${createGroupPath(location.pathname)}/${group.id}`}
                            className="stretched-link"
                          >
                            {group.name}
                          </Link>
                        </h3>
                        {group.splitwiseId && <Badge variant="info">Splitwise</Badge>}
                        {person && <Badge variant="info">Person</Badge>}
                      </div>
                      {group.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
                      )}
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  </div>

                  {/* Stats */}
                  <div className="mt-4 space-y-3">
                    {!person && (
                      <div className="flex items-center gap-3 text-sm">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                          <Users className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{totalMembers} members</p>
                          <p className="text-xs text-muted-foreground">In this group</p>
                        </div>
                      </div>
                    )}

                    {group.members && (
                      <div className="flex items-center gap-3 text-sm">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${balanceTone.bg}`}
                        >
                          <TrendingUp className={`h-4 w-4 ${balanceTone.text}`} />
                        </div>
                        <div>
                          <p className={`font-medium ${balanceTone.text}`}>
                            {balanceText(
                              yourBalance,
                              formatLocale,
                              person ? group.name : undefined,
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">Your balance</p>
                        </div>
                      </div>
                    )}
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
