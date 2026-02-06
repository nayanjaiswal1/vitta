import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system';
import { Button } from '@/components/ui/button';
import {
  useHousehold,
  useHouseholdSummary,
  useMembers,
  useSpendingLimits,
  useAllowances,
} from '../hooks/useHouseholds';
import { HouseholdRole } from '../types';
import { Users, DollarSign, TrendingUp, TrendingDown, Settings, UserPlus } from 'lucide-react';
import MembersSection from '../components/MembersSection';
import SpendingLimitsSection from '../components/SpendingLimitsSection';
import AllowancesSection from '../components/AllowancesSection';
import InviteMemberDialog from '../components/InviteMemberDialog';

export default function HouseholdDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  const { data: household, isLoading: householdLoading } = useHousehold(id!);
  const { data: summary, isLoading: summaryLoading } = useHouseholdSummary(id!);
  const { data: members } = useMembers(id!);
  const { data: spendingLimits } = useSpendingLimits(id!);
  const { data: allowances } = useAllowances(id!);

  const currentUserMembership = members?.find(m => m.userId === 'current-user-id'); // TODO: Get from auth context
  const isAdmin = currentUserMembership?.role === HouseholdRole.OWNER ||
                  currentUserMembership?.role === HouseholdRole.CO_ADMIN;

  if (householdLoading || summaryLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground">Loading household...</div>
      </div>
    );
  }

  if (!household || !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="text-muted-foreground">Household not found</div>
        <Link to="/households">
          <Button variant="outline">Back to Households</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <Link to="/households" className="hover:text-foreground">Households</Link>
            <span>/</span>
            <span>{household.name}</span>
          </div>
          <h1 className="text-3xl font-bold">{household.name}</h1>
          {household.description && (
            <p className="text-muted-foreground mt-1">{household.description}</p>
          )}
        </div>
        <div className="flex gap-2">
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
        </div>
      </div>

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
            <p className="text-xs text-muted-foreground mt-1">
              Active members
            </p>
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
  );
}
