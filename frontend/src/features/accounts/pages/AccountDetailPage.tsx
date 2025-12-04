import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@services/api';
import { ArrowLeft, Wallet, CreditCard, DollarSign, Banknote, Edit2, X, Save } from 'lucide-react';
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
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-32"></div>
          <div className="h-40 bg-gray-200 rounded"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <p className="text-gray-600 mb-4">Account not found</p>
          <button
            onClick={() => navigate('/accounts')}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Accounts
          </button>
        </div>
      </div>
    );
  }

  const Icon = getAccountIcon(account.type);

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{account.name} – Finance Management System</title>
        <meta name="description" content={`View details and transactions for ${account.name}`} />
      </Helmet>

      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <button
            onClick={() => navigate('/accounts')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Accounts</span>
          </button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                <Icon className="w-7 h-7 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{account.name}</h1>
                <p className="text-sm text-gray-500 capitalize mt-0.5">{account.type} Account</p>
              </div>
            </div>

            {/* Balance Section with Edit */}
            <div className="text-right">
              <p className="text-sm text-gray-500 mb-1">Current Balance</p>

              {isEditingBalance ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={editedBalance}
                    onChange={(e) => setEditedBalance(e.target.value)}
                    placeholder="Enter balance"
                    className="w-48 px-3 py-2 text-2xl font-bold text-gray-900 border-2 border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveBalance}
                    disabled={updateBalanceMutation.isPending}
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    title="Save"
                  >
                    <Save className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="p-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                    title="Cancel"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <p className="text-3xl font-bold text-gray-900">
                    {formatLocale(Number(account.balance ?? 0))}
                  </p>
                  <button
                    onClick={handleEditBalance}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit Balance"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                </div>
              )}

              {account.lastReconciledAt && !isEditingBalance && (
                <p className="text-xs text-gray-400 mt-1">
                  Last updated: {new Date(account.lastReconciledAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {(account.accountNumber || account.description) && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              {account.accountNumber && (
                <p className="text-sm text-gray-600">Account Number: {account.accountNumber}</p>
              )}
              {account.description && (
                <p className="text-sm text-gray-600 mt-1">{account.description}</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Tab Navigation */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => {
                setActiveTab('transactions');
                navigate(`/accounts/${id}`);
              }}
              className={`px-6 py-3 font-medium text-sm transition-colors relative ${
                activeTab === 'transactions'
                  ? 'text-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Transactions
              {activeTab === 'transactions' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
              )}
            </button>
            <button
              onClick={() => {
                setActiveTab('statements');
                navigate(`/accounts/${id}/statements`);
              }}
              className={`px-6 py-3 font-medium text-sm transition-colors relative ${
                activeTab === 'statements'
                  ? 'text-blue-600 bg-blue-50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              Statements
              {activeTab === 'statements' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
              )}
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'transactions' && <TransactionsTab accountId={account.id ?? id!} />}
            {activeTab === 'statements' && (
              <StatementsTab
                accountId={account.id ?? id!}
                accountName={account.name}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
