import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { investmentsApi } from '@services/api';
import { Plus, TrendingUp, TrendingDown, DollarSign, Percent } from 'lucide-react';
import InvestmentModal from '../components/InvestmentModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { InvestmentsTable } from '../components/InvestmentsTable';
import { StatusBar } from '@/components/ui/StatusBar';
import { useCurrency } from '@/hooks/useCurrency';
import { PageHeader } from '@/components/ui/PageHeader';
import { useInvestments } from '../hooks/useInvestments';
import { queryKeys } from '@/lib/queryKeys';
import { Button, selectClassName } from '@/design-system';
import { FormInput } from '@/components/ui/form-input';
import { hasNoDataYet } from '@/lib/utils';
import { INVESTMENT_TYPE_OPTIONS } from '@/config/select-options.config';

export default function InvestmentsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('');

  // Detect modal state from URL path
  const isNewModal = location.pathname === '/investments/new';
  const isEditModal = location.pathname.startsWith('/investments/edit/');
  const modalMode = isNewModal ? 'new' : isEditModal ? 'edit' : null;
  const investmentId = id;

  // Fetch investments with backend filtering
  const { data: allInvestments, isLoading } = useInvestments({
    search: searchTerm || undefined,
    type: typeFilter || undefined,
  });

  // Use investments directly from backend (already filtered)
  const investments = allInvestments;

  const { data: portfolio } = useQuery({
    queryKey: queryKeys.investments.portfolio(),
    queryFn: investmentsApi.getPortfolio,
  });

  const hasNoInvestments = hasNoDataYet(
    isLoading,
    Boolean(searchTerm || typeFilter),
    investments?.length ?? 0,
  );

  // Fetch selected investment for edit mode
  const { data: selectedInvestmentData } = useQuery({
    queryKey: queryKeys.investments.detail(investmentId!),
    queryFn: () => investmentsApi.getById(investmentId!),
    enabled: !!investmentId && modalMode === 'edit',
  });

  const deleteMutation = useMutation({
    mutationFn: investmentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.investments.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.investments.portfolio() });
    },
  });

  const handleEdit = (investment: any) => {
    navigate(`/investments/edit/${investment.id}`);
  };

  const handleCloseModal = () => {
    navigate('/investments');
  };

  const handleDelete = async (id: string) => {
    confirm({
      title: 'Delete Investment',
      message: 'Are you sure you want to delete this investment? This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(id);
      },
    });
  };

  const { formatLocale } = useCurrency();

  const portfolioStats = {
    totalInvested: portfolio?.summary.totalInvested ?? 0,
    totalCurrentValue: portfolio?.summary.totalCurrent ?? 0,
    totalROI: portfolio?.summary.totalReturns ?? 0,
    totalROIPercentage: portfolio?.summary.overallReturnPercentage ?? 0,
  };

  const statusBarItems = useMemo(
    () => [
      {
        id: 'invested',
        label: 'Invested',
        value: formatLocale(portfolioStats.totalInvested),
        icon: DollarSign,
        color: 'hsl(var(--primary))',
        details: [
          { label: 'Total Invested', value: formatLocale(portfolioStats.totalInvested) },
          { label: 'Number of Investments', value: investments?.length || 0 },
        ],
      },
      {
        id: 'current',
        label: 'Current Value',
        value: formatLocale(portfolioStats.totalCurrentValue),
        icon: TrendingUp,
        color: 'hsl(var(--success))',
        details: [
          { label: 'Current Value', value: formatLocale(portfolioStats.totalCurrentValue) },
          { label: 'Profit/Loss', value: formatLocale(portfolioStats.totalROI) },
        ],
      },
      {
        id: 'roi',
        label: 'ROI',
        value: formatLocale(portfolioStats.totalROI),
        icon: portfolioStats.totalROI >= 0 ? TrendingUp : TrendingDown,
        color: portfolioStats.totalROI >= 0 ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
        details: [
          { label: 'Total ROI', value: formatLocale(portfolioStats.totalROI) },
          {
            label: 'ROI Percentage',
            value: Number(portfolioStats.totalROIPercentage).toFixed(2) + '%',
          },
        ],
      },
      {
        id: 'percentage',
        label: 'ROI %',
        value: Number(portfolioStats.totalROIPercentage).toFixed(2) + '%',
        icon: Percent,
        color:
          portfolioStats.totalROIPercentage >= 0
            ? 'hsl(var(--success))'
            : 'hsl(var(--destructive))',
      },
    ],
    [portfolioStats, investments, formatLocale],
  );

  const activeFiltersCount = typeFilter ? 1 : 0;

  return (
    <div className="space-y-6">
      {/* Page Header - hidden when there's nothing to search/filter yet, so the empty
          state below is the only place offering to add the first investment */}
      {!hasNoInvestments && (
        <PageHeader
          showSearch={true}
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search investments..."
          showFilter={true}
          onFilterClick={() => setShowFilters(!showFilters)}
          activeFiltersCount={activeFiltersCount}
          buttons={[
            {
              label: 'Add Investment',
              icon: Plus,
              onClick: () => navigate('/investments/new'),
              variant: 'primary' as const,
            },
          ]}
        />
      )}

      {/* Filter Panel */}
      {!hasNoInvestments && showFilters && (
        <div className="rounded-lg border border-border bg-card p-4 shadow-card">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Investment Type
              </label>
              <select
                aria-label="Investment Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className={selectClassName({ className: 'w-full' })}
              >
                <option value="">All Types</option>
                {INVESTMENT_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 flex items-end gap-2">
              <Button
                onClick={() => {
                  setTypeFilter('');
                  setSearchTerm('');
                }}
                variant="outline"
              >
                Clear All
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Investments List */}
      <InvestmentsTable
        investments={investments}
        isLoading={isLoading}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onAddFirst={() => navigate('/investments/new')}
        fullPageEmptyState={hasNoInvestments}
      />

      {/* Modal */}
      <InvestmentModal
        isOpen={modalMode === 'new' || (modalMode === 'edit' && !!selectedInvestmentData)}
        investment={modalMode === 'edit' ? selectedInvestmentData : undefined}
        onClose={handleCloseModal}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />

      {/* Excel-style Status Bar */}
      {investments && investments.length > 0 && <StatusBar items={statusBarItems} />}
    </div>
  );
}
