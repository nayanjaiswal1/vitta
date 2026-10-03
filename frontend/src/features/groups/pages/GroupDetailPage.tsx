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
} from 'lucide-react';
import { StatusBar } from '@/components/ui/StatusBar';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/design-system';
import { useCurrency } from '@/hooks/useCurrency';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { AddExpenseModal } from '../components/AddExpenseModal';
import { AddMemberModal } from '../components/AddMemberModal';
import { useAuthStore } from '@stores/authStore';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { Button } from '@/components/ui/button';
import { Tabs } from '@components/tabs';
import { useUrlTab } from '@hooks/useUrlTab';

const TABS = ['expenses', 'balances', 'members'] as const;

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { symbol, formatLocale } = useCurrency();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [activeTab, setActiveTab] = useUrlTab(TABS);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const currentUser = useAuthStore((state) => state.user);
  const { setLabel, clearLabel } = useBreadcrumbContext();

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

  const groupData = group;
  const isSplitwiseSynced = !!groupData?.splitwiseId;
  const totalMembers = groupData?.members?.length || 0;
  const totalExpenses = groupData?.totalExpenses || 0;

  // Get existing member IDs for the add member modal
  const existingMemberIds = useMemo(() => {
    return groupData?.members?.map((m: any) => m.userId || m.user?.id).filter(Boolean) || [];
  }, [groupData]);
  const yourBalance = groupData?.yourBalance || 0;

  const statusBarItems = useMemo(() => {
    if (!groupData) return [];
    return [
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
          { label: 'Number of Expenses', value: groupData.expenseCount || 0 },
        ],
      },
      {
        id: 'balance',
        label: yourBalance >= 0 ? 'You are owed' : 'You owe',
        value: formatLocale(Math.abs(yourBalance)),
        icon: TrendingUp,
        color: yourBalance >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
        details: [
          { label: 'Your Balance', value: formatLocale(yourBalance) },
          { label: 'Status', value: yourBalance >= 0 ? 'Owed to you' : 'You owe' },
        ],
      },
    ];
  }, [totalMembers, totalExpenses, yourBalance, groupData, formatLocale, symbol]);

  if (isLoading) {
    return <LoadingSpinner size="lg" centered message="Loading group details..." />;
  }

  if (!group) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Group not found</p>
        <Button variant="link" onClick={() => navigate(basePath)} className="mt-4">
          Back to Groups
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(basePath)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              {isSplitwiseSynced && <Badge variant="info">Splitwise</Badge>}
            </div>
            {groupData.description && (
              <p className="text-sm text-muted-foreground">{groupData.description}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => navigate(`/groups/edit/${id}`)}
            variant="outline"
            disabled={isSplitwiseSynced}
            title={isSplitwiseSynced ? 'Synced from Splitwise — edit it there instead' : undefined}
          >
            <Settings className="h-4 w-4" />
            Settings
          </Button>
          <Button
            onClick={() => setIsAddExpenseModalOpen(true)}
            variant="default"
            disabled={isSplitwiseSynced}
            title={isSplitwiseSynced ? 'Synced from Splitwise — edit it there instead' : undefined}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {isSplitwiseSynced && (
        <div className="rounded-lg border border-info/20 bg-info/10 p-3 text-sm text-info">
          This group is synced from Splitwise and is read-only here. Make changes in Splitwise —
          they'll appear on the next sync.
        </div>
      )}

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'expenses', label: 'Expenses' },
          { id: 'balances', label: 'Balances' },
          { id: 'members', label: 'Members' },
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
                            {expense.paidBy?.name || 'Unknown'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(expense.date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-foreground">
                          {symbol()}
                          {Number(expense.amount).toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">Split {expense.splitType}</p>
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
                          {balance.from} → {balance.to}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {balance.from} owes {balance.to}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-foreground">
                          {symbol()}
                          {Number(balance.amount).toFixed(2)}
                        </p>
                        <Button
                          variant="link"
                          size="sm"
                          disabled={isSplitwiseSynced}
                          onClick={() => {
                            confirm({
                              title: 'Settle Up',
                              message: `Mark ${balance.from} as having paid ${balance.to} ${symbol()}${Number(balance.amount).toFixed(2)}?`,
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

        {activeTab === 'members' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => setIsAddMemberModalOpen(true)}
                variant="default"
                disabled={isSplitwiseSynced}
                title={
                  isSplitwiseSynced ? 'Synced from Splitwise — edit it there instead' : undefined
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
                      <p className="font-medium text-foreground">{member.name}</p>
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
