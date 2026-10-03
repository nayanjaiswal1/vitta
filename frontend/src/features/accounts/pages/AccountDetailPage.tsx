import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@services/api';
import { useAccountById } from '../hooks/useAccountById';
import {
  Wallet,
  Edit2,
  X,
  Save,
  ArrowLeftRight,
  FileText,
  Archive,
  ArchiveRestore,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { StatementsTab } from '../components/StatementsTab';
import { TransactionsTab } from '../components/TransactionsTab';
import { Button, Input, QueryBoundary } from '@/design-system';
import { Tabs } from '@components/tabs';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';
import { useCurrency } from '@/hooks/useCurrency';
import type { CurrencyCode } from '@/utils/currency';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-hot-toast';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { isCashAccount } from '../config/account-type-config';
import { AccountIcon } from '../components/AccountIcon';

type TabValue = 'transactions' | 'statements';

function getErrorMessage(error: unknown, fallback: string): string {
  const message = (error as any)?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
}

export default function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { formatLocale } = useCurrency();
  const queryClient = useQueryClient();
  const { setLabel, clearLabel } = useBreadcrumbContext();

  // Determine initial tab from URL path
  const getInitialTab = (): TabValue => {
    if (location.pathname.endsWith('/statements')) {
      return 'statements';
    }
    return 'transactions';
  };

  const [activeTab, setActiveTab] = useState<TabValue>(getInitialTab());

  // Update tab when URL changes
  useEffect(() => {
    const newTab = getInitialTab();
    if (newTab !== activeTab) {
      setActiveTab(newTab);
    }
  }, [location.pathname]);

  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [editedBalance, setEditedBalance] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmHardDelete, setConfirmHardDelete] = useState(false);

  // Fetch account details
  const { data: account, isLoading, isFetching, isError, refetch } = useAccountById(id!);

  // Register account name in breadcrumb context
  useEffect(() => {
    if (account?.name && id) {
      const path = `/accounts/${id}`;
      setLabel(path, account.name);
      return () => clearLabel(path);
    }
  }, [account?.name, id, setLabel, clearLabel]);

  // Cash accounts have no bank statement to upload/reconcile — bounce off the
  // Statements tab (including direct URL navigation) once we know the account type.
  useEffect(() => {
    if (isCashAccount(account?.type) && activeTab === 'statements') {
      setActiveTab('transactions');
      navigate(`/accounts/${id}`, { replace: true });
    }
  }, [account?.type, activeTab, id, navigate]);

  // Update balance mutation
  const updateBalanceMutation = useMutation({
    mutationFn: (newBalance: number) => accountsApi.update(account.id, { balance: newBalance }),
    onSuccess: () => {
      toast.success('Balance updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['account', account.id] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      setIsEditingBalance(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update balance');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: () => accountsApi.delete(account.id),
    onSuccess: () => {
      toast.success('Account archived — its transactions are kept, restore it anytime.');
      queryClient.invalidateQueries({ queryKey: ['account', account.id] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to archive account')),
  });

  const restoreMutation = useMutation({
    mutationFn: () => accountsApi.restore(account.id),
    onSuccess: () => {
      toast.success('Account restored');
      queryClient.invalidateQueries({ queryKey: ['account', account.id] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to restore account')),
  });

  const hardDeleteMutation = useMutation({
    mutationFn: () => accountsApi.hardDelete(account.id),
    onSuccess: () => {
      toast.success('Account permanently deleted');
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      navigate('/accounts');
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Failed to permanently delete account')),
  });

  const handleEditBalance = () => {
    setEditedBalance(account.balance?.toString() || '0');
    setIsEditingBalance(true);
  };

  const handleSaveBalance = () => {
    const newBalance = Number(editedBalance);
    if (isNaN(newBalance)) {
      toast.error('Please enter a valid balance');
      return;
    }
    updateBalanceMutation.mutate(newBalance);
  };

  const handleCancelEdit = () => {
    setIsEditingBalance(false);
    setEditedBalance('');
  };

  const isArchived = account?.isActive === false;
  // Money the stored balance holds that no recorded transaction explains (opening balance, gaps).
  const balanceGap = Number(account?.balance ?? 0) - Number(account?.calculatedBalance ?? 0);

  const detailMenuActions: MenuActionItem[] = isArchived
    ? [
        {
          id: 'restore',
          icon: ArchiveRestore,
          label: 'Restore Account',
          onClick: () => restoreMutation.mutate(),
        },
        {
          id: 'hard-delete',
          icon: Trash2,
          label: 'Delete Permanently',
          onClick: () => setConfirmHardDelete(true),
          className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
          separator: 'before',
        },
      ]
    : [
        {
          id: 'archive',
          icon: Archive,
          label: 'Archive Account',
          onClick: () => setConfirmArchive(true),
          className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
        },
      ];

  return (
    <QueryBoundary
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      data={account}
      onRetry={refetch}
      isEmpty={(a) => !a}
      loadingMessage="Loading account details..."
      errorTitle="Failed to load account"
      empty={{
        icon: Wallet,
        title: 'Account Not Found',
        description: 'The account you are looking for does not exist or has been deleted.',
        action: { label: 'Back to Accounts', onClick: () => navigate('/accounts') },
      }}
    >
      {account && (
        <div className="max-w-7xl mx-auto space-y-6 pb-10 animate-in fade-in duration-500">
          <Helmet>
            <title>{account.name} – Finance Management System</title>
          </Helmet>

          {/* Account Overview Card */}
          <div className="relative overflow-hidden rounded-card bg-primary text-primary-foreground shadow-xl">
            <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-primary-foreground/5 blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-primary-foreground/10 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-5 py-4">
              {/* Left: Icon + Name + Badge + Subtitle */}
              <div className="flex items-center gap-4">
                <AccountIcon account={account} variant="inverse" />
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-lg font-bold tracking-tight text-primary-foreground leading-none">
                      {account.name}
                    </h1>
                    <span className="capitalize px-2 py-0.5 rounded-full bg-primary-foreground/20 border border-primary-foreground/30 text-primary-foreground text-[11px] font-semibold tracking-wide">
                      {account.type}
                    </span>
                    {isArchived && (
                      <span className="px-2 py-0.5 rounded-full bg-warning/20 border border-warning/40 text-primary-foreground text-[11px] font-semibold tracking-wide">
                        Archived
                      </span>
                    )}
                  </div>
                  {(account.description || account.accountNumber) && (
                    <p className="mt-1 text-sm text-primary-foreground/70 leading-none">
                      {account.description ||
                        (account.accountNumber ? `•••• ${account.accountNumber.slice(-4)}` : '')}
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Balance */}
              <div className="flex flex-col items-start sm:items-end flex-shrink-0">
                <p className="text-[10px] text-primary-foreground/70 font-semibold uppercase tracking-widest mb-1">
                  Current Balance
                </p>
                {isEditingBalance ? (
                  <div className="flex items-center gap-2 bg-primary-foreground/10 p-1 rounded-lg backdrop-blur-sm">
                    <Input
                      type="number"
                      step="0.01"
                      value={editedBalance}
                      onChange={(e) => setEditedBalance(e.target.value)}
                      inputSize="sm"
                      className="w-32 bg-primary-foreground/10 text-primary-foreground border-primary-foreground/30 text-xl font-bold font-mono"
                      autoFocus
                    />
                    <Button
                      variant="default"
                      size="icon"
                      onClick={handleSaveBalance}
                      disabled={updateBalanceMutation.isPending}
                      className="p-1.5 rounded transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleCancelEdit}
                      className="p-1.5 rounded transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                    <div className="rounded-lg text-primary-foreground transition-colors hover:bg-primary-foreground/15 [&_button]:text-primary-foreground [&_button:hover]:bg-transparent [&_svg]:!text-primary-foreground">
                      <ConfigDrivenMenu
                        label="Account Actions"
                        actions={detailMenuActions}
                        triggerAriaLabel={`Actions for ${account.name}`}
                        size="sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="group flex items-center gap-2">
                    <span className="text-2xl font-bold text-primary-foreground tracking-tight">
                      {formatLocale(
                        Number(account.balance ?? 0),
                        account.currency as CurrencyCode | undefined,
                      )}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleEditBalance}
                      className="group-reveal rounded-lg p-1.5 !text-primary-foreground/80 transition-colors hover:!bg-primary-foreground/15 hover:!text-primary-foreground"
                      title="Edit Balance"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <div className="rounded-lg text-primary-foreground transition-colors hover:bg-primary-foreground/15 [&_button]:text-primary-foreground [&_button:hover]:bg-transparent [&_svg]:!text-primary-foreground">
                      <ConfigDrivenMenu
                        label="Account Actions"
                        actions={detailMenuActions}
                        triggerAriaLabel={`Actions for ${account.name}`}
                        size="sm"
                      />
                    </div>
                  </div>
                )}
                {account.calculatedBalance != null && !isEditingBalance && (
                  <p
                    className="text-xs text-primary-foreground/80 mt-1"
                    title="Sum of this account's transactions. A gap from the current balance is money not explained by recorded transactions (opening balance or missing entries)."
                  >
                    Calculated{' '}
                    <span className="font-semibold">
                      {formatLocale(
                        Number(account.calculatedBalance),
                        account.currency as CurrencyCode | undefined,
                      )}
                    </span>
                    {Math.abs(balanceGap) >= 0.01 && (
                      <>
                        {' · '}
                        {formatLocale(
                          balanceGap,
                          account.currency as CurrencyCode | undefined,
                        )}{' '}
                        unexplained
                      </>
                    )}
                  </p>
                )}
                {account.lastReconciledAt && !isEditingBalance && (
                  <p className="text-[10px] text-primary-foreground/70 mt-1">
                    Updated {new Date(account.lastReconciledAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          {isArchived && (
            <div className="flex items-center justify-between gap-4 rounded-card border border-warning/30 bg-warning/10 px-5 py-3">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />
                <p className="text-sm text-foreground">
                  This account is archived. It can't receive new transactions, but its history is
                  unaffected.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => restoreMutation.mutate()}
                disabled={restoreMutation.isPending}
              >
                <ArchiveRestore className="w-3.5 h-3.5 mr-1.5" />
                {restoreMutation.isPending ? 'Restoring...' : 'Restore'}
              </Button>
            </div>
          )}

          {/* Tabs & Content */}
          <div className="bg-card rounded-card border border-border overflow-hidden">
            <div className="px-6 pt-2">
              <Tabs
                tabs={[
                  {
                    id: 'transactions',
                    label: 'Transactions',
                    icon: <ArrowLeftRight className="w-4 h-4" />,
                  },
                  ...(!isCashAccount(account.type)
                    ? [
                        {
                          id: 'statements',
                          label: 'Statements',
                          icon: <FileText className="w-4 h-4" />,
                        },
                      ]
                    : []),
                ]}
                activeTab={activeTab}
                onTabChange={(tabId) => {
                  const tab = tabId as TabValue;
                  setActiveTab(tab);
                  navigate(
                    tab === 'transactions' ? `/accounts/${id}` : `/accounts/${id}/statements`,
                  );
                }}
                variant="underline"
              />
            </div>

            <div className="p-6 bg-muted/30 min-h-[500px]">
              {activeTab === 'transactions' && <TransactionsTab accountId={account.id ?? id!} />}
              {activeTab === 'statements' && !isCashAccount(account.type) && (
                <StatementsTab
                  accountId={account.id ?? id!}
                  accountName={account.name}
                  currency={account.currency}
                />
              )}
            </div>
          </div>

          <ConfirmDialog
            isOpen={confirmArchive}
            onClose={() => setConfirmArchive(false)}
            onConfirm={() => archiveMutation.mutateAsync()}
            title="Archive this account?"
            message={`"${account.name}" will be hidden from pickers and can no longer receive new transactions. Its existing transactions and history stay fully intact, and you can restore it anytime.`}
            confirmLabel="Archive"
            variant="warning"
            isLoading={archiveMutation.isPending}
          />

          <ConfirmDialog
            isOpen={confirmHardDelete}
            onClose={() => setConfirmHardDelete(false)}
            onConfirm={() => hardDeleteMutation.mutateAsync()}
            title="Permanently delete this account?"
            message={`"${account.name}" will be removed for good — this only works if it has zero transactions, and cannot be undone.`}
            confirmLabel="Delete Permanently"
            variant="danger"
            isLoading={hardDeleteMutation.isPending}
          />
        </div>
      )}
    </QueryBoundary>
  );
}
