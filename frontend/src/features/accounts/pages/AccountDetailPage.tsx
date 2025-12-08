import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@services/api';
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
  ChevronRight,
} from 'lucide-react';
import { StatementsTab } from '../components/StatementsTab';
import { TransactionsTab } from '../components/TransactionsTab';
import { useCurrency } from '@/hooks/useCurrency';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-hot-toast';

type TabValue = 'transactions' | 'statements';

export default function AccountDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { formatLocale } = useCurrency();
  const queryClient = useQueryClient();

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
  const { data: accountResponse, isLoading } = useQuery({
    queryKey: ['account', id],
    queryFn: () => accountsApi.getOne(id!),
    enabled: !!id,
  });

  const account = accountResponse?.data;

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

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-gray-500 font-medium animate-pulse">Loading account details...</p>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Account Not Found</h2>
          <p className="text-gray-500 mb-6">
            The account you are looking for does not exist or has been deleted.
          </p>
          <button
            onClick={() => navigate('/accounts')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
          >
            Back to Accounts
          </button>
        </div>
      </div>
    );
  }

  const Icon = getAccountIcon(account.type);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10 animate-in fade-in duration-500">
      <Helmet>
        <title>{account.name} – Finance Management System</title>
      </Helmet>

      {/* Page Title & Breadcrumbs */}
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-4">
        <Link to="/accounts" className="hover:text-gray-900 transition-colors">
          Accounts
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="font-medium text-gray-900">{account.name}</span>
      </nav>

      {/* Account Overview Card */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-gray-900 to-gray-800 text-white shadow-lg">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 h-64 w-64 rounded-full bg-white/5 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl"></div>

        <div className="relative z-10 p-4 md:p-5">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center shadow-inner border border-white/10">
                <Icon className="w-6 h-6 text-blue-300" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">{account.name}</h1>
                <div className="flex items-center gap-2 mt-0.5 text-gray-400">
                  <span className="capitalize px-1.5 py-0.5 rounded bg-white/5 border border-white/5 text-[10px] font-medium">
                    {account.type}
                  </span>
                  {account.accountNumber && (
                    <span className="text-xs font-mono opacity-70">
                      •••• {account.accountNumber.slice(-4)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end">
              <p className="text-xs text-gray-400 font-medium mb-0.5 uppercase tracking-wider">
                Current Balance
              </p>

              {isEditingBalance ? (
                <div className="flex items-center gap-2 bg-white/10 p-1 rounded-lg backdrop-blur-sm">
                  <input
                    type="number"
                    step="0.01"
                    value={editedBalance}
                    onChange={(e) => setEditedBalance(e.target.value)}
                    className="w-32 px-2 py-1 bg-gray-900/50 text-white border border-gray-600 rounded focus:outline-none focus:border-blue-400 text-lg font-bold font-mono"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveBalance}
                    disabled={updateBalanceMutation.isPending}
                    className="p-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="p-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="group flex items-center gap-2">
                  <span className="text-2xl font-bold text-white tracking-tight">
                    {formatLocale(Number(account.balance ?? 0))}
                  </span>
                  <button
                    onClick={handleEditBalance}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                    title="Edit Balance"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {account.lastReconciledAt && !isEditingBalance && (
                <p className="text-[10px] text-gray-500 mt-1">
                  Updated: {new Date(account.lastReconciledAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {account.description && (
            <div className="mt-4 pt-3 border-t border-white/10">
              <p className="text-gray-400 text-xs leading-relaxed max-w-2xl">
                {account.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs & Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-100 px-6">
          <div className="flex gap-8">
            <button
              onClick={() => {
                setActiveTab('transactions');
                navigate(`/accounts/${id}`);
              }}
              className={`group flex items-center gap-2 py-4 text-sm font-medium border-b-2 transition-all ${
                activeTab === 'transactions'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-200'
              }`}
            >
              <ArrowLeftRight
                className={`w-4 h-4 ${activeTab === 'transactions' ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'}`}
              />
              Transactions
            </button>
            <button
              onClick={() => {
                setActiveTab('statements');
                navigate(`/accounts/${id}/statements`);
              }}
              className={`group flex items-center gap-2 py-4 text-sm font-medium border-b-2 transition-all ${
                activeTab === 'statements'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-200'
              }`}
            >
              <FileText
                className={`w-4 h-4 ${activeTab === 'statements' ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'}`}
              />
              Statements
            </button>
          </div>
        </div>

        <div className="p-6 bg-gray-50/50 min-h-[500px]">
          {activeTab === 'transactions' && <TransactionsTab accountId={account.id ?? id!} />}
          {activeTab === 'statements' && (
            <StatementsTab accountId={account.id ?? id!} accountName={account.name} />
          )}
        </div>
      </div>
    </div>
  );
}
