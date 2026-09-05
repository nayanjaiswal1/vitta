import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@services/api';
import { useAccountById } from '../hooks/useAccountById';
import {
  Wallet,
  CreditCard,
  DollarSign,
  Banknote,
  Edit2,
  X,
  Save,
  ArrowLeftRight,
  FileText,
} from 'lucide-react';
import { StatementsTab } from '../components/StatementsTab';
import { TransactionsTab } from '../components/TransactionsTab';
import { QueryBoundary } from '@/design-system';
import { Button } from '@/components/ui/button';
import { useCurrency } from '@/hooks/useCurrency';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-hot-toast';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';

type TabValue = 'transactions' | 'statements';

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

  // Update balance mutation
  const updateBalanceMutation = useMutation({
    mutationFn: (newBalance: number) =>
      accountsApi.update(account.id, {
        balance: newBalance,
        lastReconciledAt: new Date().toISOString(),
        lastReconciledBalance: newBalance,
      }),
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

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'bank':
        return Banknote;
      case 'card':
        return CreditCard;
      case 'wallet':
        return Wallet;
      case 'cash':
        return DollarSign;
      default:
        return Wallet;
    }
  };

  const Icon = getAccountIcon(account?.type);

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
                <div className="h-11 w-11 bg-primary-foreground/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-primary-foreground/10 flex-shrink-0">
                  <Icon className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-lg font-bold tracking-tight text-primary-foreground leading-none">
                      {account.name}
                    </h1>
                    <span className="capitalize px-2 py-0.5 rounded-full bg-primary-foreground/20 border border-primary-foreground/30 text-primary-foreground text-[11px] font-semibold tracking-wide">
                      {account.type}
                    </span>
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
                    <input
                      type="number"
                      step="0.01"
                      value={editedBalance}
                      onChange={(e) => setEditedBalance(e.target.value)}
                      className="w-32 px-2 py-1 bg-primary-foreground/10 text-primary-foreground border border-primary-foreground/30 rounded focus:outline-none focus:border-primary-foreground/50 text-xl font-bold font-mono"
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
                  </div>
                ) : (
                  <div className="group flex items-center gap-2">
                    <span className="text-2xl font-bold text-primary-foreground tracking-tight">
                      {formatLocale(Number(account.balance ?? 0))}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleEditBalance}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10 rounded-lg transition-all"
                      title="Edit Balance"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
                {account.lastReconciledAt && !isEditingBalance && (
                  <p className="text-[10px] text-primary-foreground/70 mt-1">
                    Updated {new Date(account.lastReconciledAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Tabs & Content */}
          <div className="bg-card rounded-card border border-border overflow-hidden">
            <div className="border-b border-border px-6">
              <div className="flex gap-8">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setActiveTab('transactions');
                    navigate(`/accounts/${id}`);
                  }}
                  className={`group flex items-center gap-2 rounded-none border-b-2 h-auto py-4 px-1 text-sm font-medium transition-all ${
                    activeTab === 'transactions'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                  }`}
                >
                  <ArrowLeftRight
                    className={`w-4 h-4 ${activeTab === 'transactions' ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`}
                  />
                  Transactions
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setActiveTab('statements');
                    navigate(`/accounts/${id}/statements`);
                  }}
                  className={`group flex items-center gap-2 rounded-none border-b-2 h-auto py-4 px-1 text-sm font-medium transition-all ${
                    activeTab === 'statements'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                  }`}
                >
                  <FileText
                    className={`w-4 h-4 ${activeTab === 'statements' ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`}
                  />
                  Statements
                </Button>
              </div>
            </div>

            <div className="p-6 bg-muted/30 min-h-[500px]">
              {activeTab === 'transactions' && <TransactionsTab accountId={account.id ?? id!} />}
              {activeTab === 'statements' && (
                <StatementsTab accountId={account.id ?? id!} accountName={account.name} />
              )}
            </div>
          </div>
        </div>
      )}
    </QueryBoundary>
  );
}
