import { useState, useMemo } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  Wallet,
  CreditCard,
  DollarSign,
  Banknote,
  CheckCircle,
  Clock,
  GitCompare,
  LayoutGrid,
  Layers,
  TrendingUp,
  Table,
} from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import AccountModal from '../components/AccountModal';
import { AccountStackedView } from '../components/AccountStackedView';
import { AccountGridCard } from '../components/AccountGridCard';
import { useAccounts } from '../hooks/useAccounts';
import { ConfirmDialog } from '@components/ui/ConfirmDialog';
import { useConfirm } from '@hooks/useConfirm';
import { useQuery } from '@tanstack/react-query';
import { accountsApi, exportApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { UsageLimitBanner, ProtectedAction } from '@/components/feature-gate';
import { FeatureFlag } from '@/config/subscription-config';
import { StatusBar } from '@/components/ui/StatusBar';
import { useCurrency } from '@/hooks/useCurrency';
import { PageHeader } from '@/components/ui/PageHeader';

type ViewMode = 'table' | 'stacked';
type ExportFormat = 'csv' | 'pdf';

export default function AccountsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { symbol } = useCurrency();
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('');

  const {
    data: allAccounts,
    isLoading,
    create: createAccount,
    update: updateAccount,
    delete: deleteAccount,
    isCreating,
    isUpdating,
    isDeleting,
  } = useAccounts();

  const accounts = useMemo(() => {
    if (!allAccounts) return [];

    let filtered = allAccounts;

    if (searchTerm) {
      const lowerTerm = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (acc: any) =>
          acc.name.toLowerCase().includes(lowerTerm) || acc.type.toLowerCase().includes(lowerTerm),
      );
    }

    if (typeFilter) {
      filtered = filtered.filter((acc: any) => acc.type === typeFilter);
    }

    return filtered;
  }, [allAccounts, searchTerm, typeFilter]);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [selectedAccountForEdit, setSelectedAccountForEdit] = useState<any>(null);

  const { confirm, confirmState, closeConfirm } = useConfirm();

  // Fetch single account data when in edit mode
  const { data: selectedAccountData } = useQuery({
    queryKey: ['account', selectedAccountForEdit?.id],
    queryFn: () => accountsApi.getOne(selectedAccountForEdit.id),
    enabled: !!selectedAccountForEdit?.id && modalMode === 'edit',
  });

  const handleEdit = (account: any) => {
    setSelectedAccountForEdit(account);
    setModalMode('edit');
  };

  const handleDelete = async (id: string, name: string) => {
    confirm({
      title: 'Delete Account',
      message: `Are you sure you want to delete "${name}"? This action cannot be undone.`,
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await deleteAccount(id);
          toast.success('Account deleted successfully');
        } catch (error) {
          toast.error('Failed to delete account');
        }
      },
    });
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setSelectedAccountForEdit(null);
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

  const { formatLocale } = useCurrency();

  const totalBalance = useMemo(
    () => (Array.isArray(accounts) ? accounts.reduce((sum: number, acc: any) => sum + Number(acc.balance), 0) : 0),
    [accounts],
  );
  const reconciledCount = useMemo(
    () => (Array.isArray(accounts) ? accounts.filter((acc: any) => acc.reconciliationStatus === 'reconciled').length : 0),
    [accounts],
  );
  const inProgressCount = useMemo(
    () => (Array.isArray(accounts) ? accounts.filter((acc: any) => acc.reconciliationStatus === 'in_progress').length : 0),
    [accounts],
  );

  const statusBarItems = useMemo(
    () => [
      {
        id: 'total',
        label: 'Total Balance',
        value: formatLocale(totalBalance),
        icon: TrendingUp,
        color: '#10b981',
        details: [
          { label: 'Total Balance', value: formatLocale(totalBalance) },
          { label: 'Total Accounts', value: accounts?.length || 0 },
        ],
      },
      {
        id: 'accounts',
        label: 'Accounts',
        value: accounts?.length || 0,
        icon: Wallet,
        color: '#3b82f6',
        details: [
          {
            label: 'Bank Accounts',
            value: Array.isArray(accounts) ? accounts.filter((a: any) => a.type === 'bank').length : 0,
          },
          { label: 'Cards', value: Array.isArray(accounts) ? accounts.filter((a: any) => a.type === 'card').length : 0 },
          {
            label: 'Wallets',
            value: Array.isArray(accounts) ? accounts.filter((a: any) => a.type === 'wallet').length : 0,
          },
          { label: 'Cash', value: Array.isArray(accounts) ? accounts.filter((a: any) => a.type === 'cash').length : 0 },
        ],
      },
      {
        id: 'reconciled',
        label: 'Reconciled',
        value: reconciledCount,
        icon: CheckCircle,
        color: '#10b981',
        details: [
          { label: 'Reconciled', value: reconciledCount },
          { label: 'In Progress', value: inProgressCount },
          {
            label: 'Not Reconciled',
            value: (accounts?.length || 0) - reconciledCount - inProgressCount,
          },
        ],
      },
    ],
    [totalBalance, accounts, reconciledCount, inProgressCount, formatLocale],
  );

  const handleReconcile = (account: any) => {
    navigate(
      `/reconciliation?accountId=${account.id}&accountName=${encodeURIComponent(account.name)}`,
    );
  };

  const activeFiltersCount = typeFilter ? 1 : 0;

  return (
    <div className={viewMode === 'stacked' ? '' : 'space-y-4 sm:space-y-6'}>
      {/* Only show header and banner in grid view */}
      {viewMode === 'table' && (
        <>
          {/* Usage Limit Warning */}
          <UsageLimitBanner resource="maxAccounts" />

          {/* Page Header */}
          <PageHeader
            breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Accounts' }]}
            showSearch={true}
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search accounts..."
            showFilter={true}
            onFilterClick={() => setShowFilters(!showFilters)}
            activeFiltersCount={activeFiltersCount}
            buttons={[
              ...(accounts && accounts.length > 0
                ? [
                    {
                      label: 'Table',
                      icon: Table,
                      onClick: () => setViewMode('table'),
                      variant: (viewMode === 'table' ? 'primary' : 'outline') as
                        | 'primary'
                        | 'outline',
                      className: 'hidden sm:flex',
                    },
                    {
                      label: 'Stacked',
                      icon: Layers,
                      onClick: () => setViewMode('stacked'),
                      variant: (viewMode === 'stacked' ? 'primary' : 'outline') as
                        | 'primary'
                        | 'outline',
                      className: 'hidden sm:flex',
                    },
                  ]
                : []),
              {
                label: 'Add Account',
                icon: Plus,
                onClick: () => setModalMode('create'),
                variant: 'primary' as const,
              },
            ]}
          />

          {/* Filter Panel */}
          {showFilters && (
            <div className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Account Type
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">All Types</option>
                    <option value="bank">Bank</option>
                    <option value="card">Card</option>
                    <option value="wallet">Wallet</option>
                    <option value="cash">Cash</option>
                  </select>
                </div>
                <div className="sm:col-span-2 flex items-end gap-2">
                  <button
                    onClick={() => {
                      setTypeFilter('');
                      setSearchTerm('');
                    }}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Clear All
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* View toggle for stacked view */}
      {viewMode === 'stacked' && accounts && accounts.length > 0 && (
        <div className="mb-4 flex justify-end">
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('table')}
              className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-white transition-colors"
              aria-label="Table view"
            >
              <Table className="h-4 w-4" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              onClick={() => setViewMode('stacked')}
              className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium bg-white text-gray-900 shadow-sm"
              aria-label="Stacked view"
            >
              <Layers className="h-4 w-4" />
              <span className="hidden sm:inline">Stacked</span>
            </button>
          </div>
        </div>
      )}

      {/* Accounts Views */}
      {isLoading ? (
        <div className="rounded-lg bg-white p-12 text-center shadow">
          <p className="text-gray-500">Loading accounts...</p>
        </div>
      ) : accounts?.length === 0 ? (
        <div className="rounded-lg bg-white p-12 text-center shadow">
          <Wallet className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-4 text-lg font-medium text-gray-900">No accounts yet</p>
          <p className="mt-2 text-sm text-gray-500">Get started by creating your first account</p>
          <button
            onClick={() => setModalMode('create')}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Add Your First Account
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Name
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Type
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Balance
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="w-[1%] whitespace-nowrap pl-4 pr-2 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Array.isArray(accounts) && accounts.map((account: any) => {
                  const Icon = getAccountIcon(account.type);
                  return (
                    <tr
                      key={account.id}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/accounts/${account.id}`)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-gray-100 text-gray-500">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{account.name}</div>
                            <div className="text-sm text-gray-500 font-mono">
                              •••• {account.id.slice(-4)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 uppercase">
                          {account.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">
                          {formatLocale(account.balance)}
                        </div>
                        {account.currency && account.currency !== 'USD' && (
                          <div className="text-xs text-gray-500">{account.currency}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {account.reconciliationStatus === 'reconciled' ? (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                            Reconciled
                          </span>
                        ) : account.reconciliationStatus === 'in_progress' ? (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                            In Progress
                          </span>
                        ) : (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                            Pending
                          </span>
                        )}
                      </td>
                      <td
                        className="pl-4 pr-2 py-4 whitespace-nowrap text-right text-sm font-medium"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleReconcile(account)}
                            className="text-indigo-600 hover:text-indigo-900 p-1 hover:bg-indigo-50 rounded"
                            title="Reconcile"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(account)}
                            className="text-blue-600 hover:text-blue-900 p-1 hover:bg-blue-50 rounded"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(account.id, account.name)}
                            className="text-red-600 hover:text-red-900 p-1 hover:bg-red-50 rounded"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <AccountStackedView
          accounts={accounts || []}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onReconcile={handleReconcile}
          getAccountIcon={getAccountIcon}
        />
      )}

      {/* Modal */}
      <AccountModal
        account={modalMode === 'edit' ? selectedAccountData?.data : null}
        isOpen={!!modalMode}
        onClose={handleCloseModal}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog {...confirmState} onClose={closeConfirm} isLoading={isDeleting} />

      {/* Excel-style Status Bar */}
      {accounts && accounts.length > 0 && <StatusBar items={statusBarItems} />}
    </div>
  );
}
