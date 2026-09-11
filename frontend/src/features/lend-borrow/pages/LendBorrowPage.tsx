import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Plus, DollarSign, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import { StatusBar } from '@/components/ui/StatusBar';
import { useCurrency } from '@/hooks/useCurrency';
import { PageHeader } from '@/components/ui/PageHeader';
import LendBorrowModal from '../components/LendBorrowModal';
import PaymentModal from '../components/PaymentModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable } from '@components/table';
import { Filters } from '@components/filters';
import { getLendBorrowColumns } from '../config/lendBorrowTable.config';
import { getLendBorrowFilters } from '../config/lendBorrowFilters.config';
import { queryKeys } from '@/lib/queryKeys';
import { useEntityModal } from '@/hooks/useEntityModal';
import { lendBorrowApi } from '@services/api';
import { hasNoDataYet } from '@/lib/utils';

export default function LendBorrowPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const paymentModal = useEntityModal<any>();
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Detect modal state from URL path
  const isNewModal =
    location.pathname === '/lend-borrow/new' ||
    location.pathname === '/shared-finance/lend-borrow/new';
  const isEditModal =
    location.pathname.startsWith('/lend-borrow/edit/') ||
    location.pathname.startsWith('/shared-finance/lend-borrow/edit/');
  const modalMode = isNewModal ? 'new' : isEditModal ? 'edit' : null;
  const recordId = id;

  const { data: records, isLoading } = useQuery({
    queryKey: queryKeys.lendBorrow.list(filters, searchTerm),
    queryFn: () => lendBorrowApi.getAll({ ...filters, search: searchTerm || undefined }),
  });

  const { data: summary } = useQuery({
    queryKey: queryKeys.lendBorrow.summary(),
    queryFn: lendBorrowApi.getSummary,
  });

  // Fetch selected record for edit mode
  const { data: selectedRecordData } = useQuery({
    queryKey: queryKeys.lendBorrow.detail(recordId!),
    queryFn: () => lendBorrowApi.getOne(recordId!),
    enabled: !!recordId && modalMode === 'edit',
  });

  const deleteMutation = useMutation({
    mutationFn: lendBorrowApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lendBorrow.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.lendBorrow.summary() });
    },
  });

  const convertToGroupMutation = useMutation({
    mutationFn: lendBorrowApi.convertToGroup,
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lendBorrow.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups.all });
      // Navigate to the new group
      if (response.data?.groupId) {
        navigate(`/groups/${response.data.groupId}`);
      }
    },
  });

  const handleEdit = (record: any) => {
    const basePath = location.pathname.includes('/shared-finance')
      ? '/shared-finance/lend-borrow'
      : '/lend-borrow';
    navigate(`${basePath}/edit/${record.id}`);
  };

  const handleCloseModal = () => {
    const basePath = location.pathname.includes('/shared-finance')
      ? '/shared-finance/lend-borrow'
      : '/lend-borrow';
    navigate(basePath);
  };

  const handleDelete = async (id: string) => {
    confirm({
      title: 'Delete Record',
      message: 'Are you sure you want to delete this record? This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(id);
      },
    });
  };

  const handleRecordPayment = (record: any) => {
    paymentModal.openEdit(record);
  };

  const handleConvertToGroup = async (record: any) => {
    confirm({
      title: 'Convert to Shared Expense Group',
      message: `Convert this ${record.type} record with ${record.personName} into a 2-person shared expense group? This will allow you to track multiple expenses together.`,
      variant: 'info',
      confirmLabel: 'Convert to Group',
      onConfirm: async () => {
        await convertToGroupMutation.mutateAsync(record.id);
      },
    });
  };

  const { formatLocale } = useCurrency();

  const rawSummary = summary || { lending: {}, borrowing: {} };
  const summaryData = {
    totalLent: Number(rawSummary.lending?.total ?? 0),
    totalBorrowed: Number(rawSummary.borrowing?.total ?? 0),
    totalOwed: Number(rawSummary.lending?.outstanding ?? 0),
    totalOwing: Number(rawSummary.borrowing?.outstanding ?? 0),
  };

  const statusBarItems = useMemo(
    () => [
      {
        id: 'lent',
        label: 'Lent',
        value: formatLocale(summaryData.totalLent),
        icon: TrendingUp,
        color: 'hsl(var(--success))',
        details: [
          { label: 'Total Amount Lent', value: formatLocale(summaryData.totalLent) },
          { label: 'Amount Owed to You', value: formatLocale(summaryData.totalOwed) },
        ],
      },
      {
        id: 'borrowed',
        label: 'Borrowed',
        value: formatLocale(summaryData.totalBorrowed),
        icon: TrendingDown,
        color: 'hsl(var(--destructive))',
        details: [
          { label: 'Total Amount Borrowed', value: formatLocale(summaryData.totalBorrowed) },
          { label: 'Amount You Owe', value: formatLocale(summaryData.totalOwing) },
        ],
      },
      {
        id: 'owed',
        label: 'Owed to You',
        value: formatLocale(summaryData.totalOwed),
        icon: DollarSign,
        color: 'hsl(var(--primary))',
      },
      {
        id: 'owing',
        label: 'You Owe',
        value: formatLocale(summaryData.totalOwing),
        icon: AlertCircle,
        color: 'hsl(var(--warning))',
      },
    ],
    [summaryData, formatLocale],
  );

  const columns = getLendBorrowColumns(
    handleEdit,
    handleDelete,
    handleRecordPayment,
    handleConvertToGroup,
  );
  const filterConfigs = getLendBorrowFilters();

  const handleFilterChange = (key: string, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters({});
    setSearchTerm('');
  };

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;
  const recordsData = Array.isArray(records) ? records : [];
  const hasNoRecords = hasNoDataYet(
    isLoading,
    Boolean(searchTerm) || activeFiltersCount > 0,
    recordsData.length,
  );

  const goToNewRecord = () => {
    const basePath = location.pathname.includes('/shared-finance')
      ? '/shared-finance/lend-borrow'
      : '/lend-borrow';
    navigate(`${basePath}/new`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header - hidden when there's nothing to search/filter yet, so the empty
          state below is the only place offering to add the first record */}
      {!hasNoRecords && (
        <PageHeader
          showSearch={true}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search records..."
          showFilter={true}
          onFilterClick={() => setShowFilters(!showFilters)}
          activeFiltersCount={activeFiltersCount}
          buttons={[
            {
              label: 'Add Record',
              icon: Plus,
              onClick: goToNewRecord,
              variant: 'primary' as const,
            },
          ]}
        />
      )}

      {/* Filters Panel */}
      {!hasNoRecords && showFilters && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-card">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Filters
              filters={filterConfigs}
              values={filters}
              onChange={handleFilterChange}
              onClear={handleClearFilters}
            />
          </div>
        </div>
      )}

      {/* Records Table */}
      <DataTable
        columns={columns}
        data={recordsData}
        keyExtractor={(row) => row.id}
        loading={isLoading}
        emptyMessage="No records yet"
        emptyAction={{ label: 'Add Your First Record', onClick: goToNewRecord }}
      />

      {/* Modals */}
      <LendBorrowModal
        isOpen={!!modalMode}
        record={modalMode === 'edit' ? selectedRecordData : null}
        onClose={handleCloseModal}
      />

      <PaymentModal
        isOpen={paymentModal.open}
        record={paymentModal.entity}
        onClose={paymentModal.close}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />

      {/* Excel-style Status Bar */}
      <StatusBar items={statusBarItems} />
    </div>
  );
}
