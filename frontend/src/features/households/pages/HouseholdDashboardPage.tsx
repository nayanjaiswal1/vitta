import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, QueryBoundary } from '@/design-system';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@stores/authStore';
import { useHousehold, useHouseholdSummary, useMembers } from '../hooks/useHouseholds';
import { HouseholdRole } from '@/types/group.types';
import { Users, DollarSign, TrendingUp, TrendingDown, Settings, UserPlus } from 'lucide-react';
import MembersSection from '../components/MembersSection';
import SpendingLimitsSection from '../components/SpendingLimitsSection';
import AllowancesSection from '../components/AllowancesSection';
import InviteMemberDialog from '../components/InviteMemberDialog';
import { PageTitle } from '@/components/ui/PageTitle';

export default function HouseholdDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  // Get current user from auth context
  const { user } = useAuthStore();
  const currentUserId = user?.id;

  const {
    data: household,
    isLoading: householdLoading,
    isFetching: householdFetching,
    isError: householdError,
    refetch: refetchHousehold,
  } = useHousehold(id!);
  const {
    data: summary,
    isLoading: summaryLoading,
    isFetching: summaryFetching,
    isError: summaryError,
    refetch: refetchSummary,
  } = useHouseholdSummary(id!);
  const { data: members } = useMembers(id!);

  // Find current user's membership in the household
  const currentUserMembership = members?.find((m) => m.userId === currentUserId);
  const isAdmin =
    currentUserMembership?.role === HouseholdRole.OWNER ||
    currentUserMembership?.role === HouseholdRole.CO_ADMIN;

  const data = household && summary ? { household, summary } : undefined;

  return (
    <QueryBoundary
      isLoading={householdLoading || summaryLoading}
      isFetching={householdFetching || summaryFetching}
      isError={householdError || summaryError}
      data={data}
      onRetry={() => {
        refetchHousehold();
        refetchSummary();
      }}
      loadingMessage="Loading household..."
      errorTitle="Failed to load household"
      empty={{
        title: 'Household not found',
        action: { label: 'Back to Households', onClick: () => navigate('/households') },
      }}
    >
      {({ household, summary }) => (
        <div className="container mx-auto p-6 space-y-6">
          {/* Header */}
          <PageTitle
            title={household.name}
            description={household.description || undefined}
            actions={
              <>
                {isAdmin && (
                  <Button onClick={() => setInviteDialogOpen(true)}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Invite Member
                  </Button>
                )}
                {isAdmin && (
                  <Link to={`/households/${id}/settings`}>
                    <Button variant="outline">
                      <Settings className="h-4 w-4 mr-2" />
                      Settings
                    </Button>
                  </Link>
                )}
              </>
            }
          />

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary.household.currency} {summary.totalBalance.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Across {summary.totalAccounts} accounts
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Monthly Income</CardTitle>
                <TrendingUp className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-success">
                  {summary.household.currency} {summary.monthlyIncome.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground mt-1">This month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Monthly Expenses</CardTitle>
                <TrendingDown className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive">
                  {summary.household.currency} {summary.monthlyExpenses.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground mt-1">This month</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Members</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {summary.activeMembers} / {summary.totalMembers}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Active members</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MembersSection householdId={id!} isAdmin={isAdmin} />
            <SpendingLimitsSection householdId={id!} isAdmin={isAdmin} />
          </div>

          <AllowancesSection householdId={id!} isAdmin={isAdmin} />

          {/* Invite Member Dialog */}
          {isAdmin && (
            <InviteMemberDialog
              householdId={id!}
              open={inviteDialogOpen}
              onOpenChange={setInviteDialogOpen}
            />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}
