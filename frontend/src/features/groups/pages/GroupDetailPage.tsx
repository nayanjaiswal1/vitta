import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { groupsApi } from '@services/api';
import {
  ArrowLeft,
  Users,
  DollarSign,
  Plus,
  Settings,
  TrendingUp,
  Receipt,
  User,
  Calendar,
  Trash2,
} from 'lucide-react';
import { StatusBar } from '@/components/ui/StatusBar';
import { Badge, Button } from '@/design-system';
import { LoadingSpinner } from '@/design-system';
import { useCurrency } from '@/hooks/useCurrency';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'sonner';
import { AddExpenseModal } from '../components/AddExpenseModal';
import { AddMemberModal } from '../components/AddMemberModal';
import { useAuthStore } from '@stores/authStore';
import { formatDate } from '@/lib/utils';
import GroupModal from '../components/GroupModal';
import {
  balanceText,
  isPersonGroup,
  memberName,
  myBalance,
  useSharedFinanceBreadcrumb,
} from '../utils/groupMembers';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { Tabs } from '@components/tabs';
import { useUrlTab } from '@hooks/useUrlTab';

const TABS = ['expenses', 'balances', 'members'] as const;

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { formatLocale } = useCurrency();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [activeTab, setActiveTab] = useUrlTab(TABS);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const currentUser = useAuthStore((state) => state.user);
  const { setLabel, clearLabel } = useBreadcrumbContext();
  useSharedFinanceBreadcrumb();

  // Determine base path for navigation
  const basePath = location.pathname.includes('/shared-finance')
    ? '/shared-finance/groups'
    : '/groups';

  const { data: group, isLoading } = useQuery({
    queryKey: ['group', id],
    queryFn: () => groupsApi.getOne(id!),
    enabled: !!id,
  });

  // Register group name in breadcrumb
  useEffect(() => {
    if (group?.name && id) {
      const path =
        basePath === '/shared-finance/groups' ? `/shared-finance/groups/${id}` : `/groups/${id}`;
      setLabel(path, group.name);
      return () => clearLabel(path);
    }
  }, [group?.name, id, basePath, setLabel, clearLabel]);

  const { data: expenses } = useQuery({
    queryKey: ['group-expenses', id],
    queryFn: () => groupsApi.getExpenses(id!),
    enabled: !!id,
  });

  const { data: balances } = useQuery({
    queryKey: ['group-balances', id],
    queryFn: () => groupsApi.getSettlements(id!),
    enabled: !!id,
  });

  const settleUpMutation = useMutation({
    mutationFn: (data: any) => groupsApi.settleUp(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group', id] });
      queryClient.invalidateQueries({ queryKey: ['group-balances', id] });
      toast.success('Settlement recorded successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to settle up');
    },
  });

  // Removes only the group/ledger; transactions already saved in accounts are left alone.
  const deleteGroupMutation = useMutation({
    mutationFn: () => groupsApi.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success('Group deleted. Your transactions were not touched.');
      navigate(basePath);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete group');
    },
  });

  const groupData = group;
  const isSplitwiseSynced = !!groupData?.splitwiseId;
  const isPerson = isPersonGroup(groupData);
  const totalMembers = groupData?.members?.length || 0;
  const expenseEntries = useMemo(
    () => (expenses ?? []).filter((e: any) => e.kind === 'expense'),
    [expenses],
  );
  const totalExpenses = expenseEntries.reduce((sum: number, e: any) => sum + Number(e.amount), 0);
  const memberById = useMemo(
    () => new Map((groupData?.members ?? []).map((m: any) => [m.id, m])),
    [groupData],
  );
  // "You" for the signed-in user, their name for everyone else.
  const nameOf = (memberId: string) => {
    const member: any = memberById.get(memberId);
    return member?.userId === currentUser?.id ? 'You' : memberName(member);
  };

  // Get existing member IDs for the add member modal
  const existingMemberIds = useMemo(() => {
    return groupData?.members?.map((m: any) => m.userId || m.user?.id).filter(Boolean) || [];
  }, [groupData]);
  const yourBalance = myBalance(groupData?.members, currentUser?.id);
  const balanceLabel = balanceText(
    yourBalance,
    formatLocale,
    isPerson ? groupData?.name : undefined,
  );

  const statusBarItems = useMemo(() => {
    if (!groupData) return [];
    const items = [
      {
        id: 'members',
        label: 'Members',
        value: totalMembers.toString(),
        icon: Users,
        color: 'hsl(var(--primary))',
        details: [
          { label: 'Total Members', value: totalMembers },
          {
            label: 'Active Members',
            value: groupData.members?.filter((m: any) => m.isActive)?.length || 0,
          },
        ],
      },
      {
        id: 'expenses',
        label: 'Total Expenses',
        value: formatLocale(totalExpenses),
        icon: DollarSign,
        color: 'hsl(var(--success))',
        details: [
          { label: 'Total Amount', value: formatLocale(totalExpenses) },
          { label: 'Number of Expenses', value: expenseEntries.length },
        ],
      },
      {
        id: 'balance',
        label: 'Balance',
        value: balanceLabel,
        icon: TrendingUp,
        color: yourBalance >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
        details: [{ label: 'Your Balance', value: formatLocale(yourBalance) }],
      },
    ];
    // A person isn't shown as a group, so there's no member count to report.
    return isPerson ? items.filter((item) => item.id !== 'members') : items;
  }, [totalMembers, totalExpenses, yourBalance, balanceLabel, isPerson, groupData, formatLocale]);

  if (isLoading) {
    return <LoadingSpinner size="lg" centered message="Loading group details..." />;
  }

  if (!group) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Not found</p>
        <Button variant="link" onClick={() => navigate(basePath)} className="mt-4">
          Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to people and groups"
            onClick={() => navigate(basePath)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-foreground">{groupData.name}</h1>
              {isPerson && <Badge variant="info">Person</Badge>}
              {isSplitwiseSynced && <Badge variant="info">Splitwise</Badge>}
            </div>
            {groupData.description && (
              <p className="text-sm text-muted-foreground">{groupData.description}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setIsEditModalOpen(true)}
            variant="outline"
            disabled={isSplitwiseSynced}
            title={isSplitwiseSynced ? 'Synced from Splitwise. Edit it there instead' : undefined}
          >
            <Settings className="h-4 w-4" />
            {isPerson ? 'Edit' : 'Settings'}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              confirm({
                title: 'Delete group',
                message: `Delete "${groupData.name}"? Only the group and its split records are removed. Transactions in your accounts are not deleted.`,
                variant: 'danger',
                confirmLabel: 'Delete group',
                onConfirm: async () => {
                  await deleteGroupMutation.mutateAsync();
                },
              })
            }
            aria-label="Delete group"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
          <Button
            onClick={() => setIsAddExpenseModalOpen(true)}
            variant="default"
            disabled={isSplitwiseSynced}
            title={isSplitwiseSynced ? 'Synced from Splitwise. Edit it there instead' : undefined}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {isSplitwiseSynced && (
        <div className="rounded-lg border border-info/20 bg-info/10 p-3 text-sm text-info">
          This group is synced from Splitwise and is read-only here. Make changes in Splitwise;
          they'll appear on the next sync.
        </div>
      )}

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'expenses', label: 'Expenses' },
          { id: 'balances', label: 'Balances' },
          ...(isPerson ? [] : [{ id: 'members', label: 'Members' }]),
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        variant="underline"
      />

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === 'expenses' && (
          <div className="space-y-4">
            {expenses?.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/50 p-12 text-center">
                <Receipt className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 font-medium text-foreground">No expenses yet</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Add your first expense to start tracking
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {expenses?.map((expense: any) => (
                  <div
                    key={expense.id}
                    className="rounded-lg border border-border bg-card p-4 hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground">{expense.description}</h4>
                        <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            {nameOf(expense.paidByMemberId)} paid
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(expense.date)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-foreground">
                          {formatLocale(Number(expense.amount))}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {expense.splitType === 'equal' ? 'Split equally' : 'Custom split'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'balances' && (
          <div className="space-y-4">
            {balances?.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/50 p-12 text-center">
                <p className="text-muted-foreground">All settled up!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {balances?.map((balance: any, index: number) => (
                  <div key={index} className="rounded-lg border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">
                          {nameOf(balance.fromId)}{' '}
                          {nameOf(balance.fromId) === 'You' ? 'owe' : 'owes'} {nameOf(balance.toId)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-foreground">
                          {formatLocale(Number(balance.amount))}
                        </p>
                        <Button
                          variant="link"
                          size="sm"
                          disabled={isSplitwiseSynced}
                          onClick={() => {
                            confirm({
                              title: 'Settle Up',
                              message: `Record that ${nameOf(balance.fromId)} paid ${nameOf(balance.toId)} ${formatLocale(Number(balance.amount))}?`,
                              variant: 'info',
                              confirmLabel: 'Settle',
                              onConfirm: async () => {
                                await settleUpMutation.mutateAsync({
                                  from: balance.fromId,
                                  to: balance.toId,
                                  amount: balance.amount,
                                });
                              },
                            });
                          }}
                          className="mt-1 h-auto p-0 text-xs"
                        >
                          Settle up
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'members' && !isPerson && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => setIsAddMemberModalOpen(true)}
                variant="default"
                disabled={isSplitwiseSynced}
                title={
                  isSplitwiseSynced ? 'Synced from Splitwise. Edit it there instead' : undefined
                }
              >
                <Plus className="h-4 w-4" />
                Add Member
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groupData.members?.map((member: any) => (
                <div key={member.id} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <User className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{memberName(member)}</p>
                      <p className="text-sm text-muted-foreground capitalize">{member.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        groupId={id!}
        existingMemberIds={existingMemberIds}
      />

      <GroupModal
        group={groupData}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
      />

      {/* Add Expense Modal */}
      <AddExpenseModal
        isOpen={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        groupId={id!}
        members={groupData?.members || []}
        currentUserId={currentUser?.id}
      />

      {/* Excel-style Status Bar */}
      <StatusBar items={statusBarItems} />
    </div>
  );
}
