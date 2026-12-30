import { clearAllCache, invalidateTransactionData } from '@config/queryClient';
import { useState, useMemo, useRef, useEffect } from 'react';
import { useUserSettings } from '@/hooks/useUserSettings';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionsApi, accountsApi, categoriesApi, budgetsApi } from '@services/api';
import { useTransactionById } from '../hooks/useTransactionById';
import { useTags, type Tag } from '@/features/tags/hooks/useTags';
import { useEmailConnectionsManagement } from '@/features/email/hooks/useEmailConnections';
import {
  Plus,
  Upload,
  Trash2,
  X,
  TrendingDown,
  DollarSign,
  AlertCircle,
  Target,
  Mail,
  RefreshCw,
  ChevronDown,
  Filter,
  ShieldCheck,
  Sparkles,
  PenLine,
  TrendingUp,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Button,
  EmptyState,
} from '@/design-system';
import TransactionModal from '../components/TransactionModal';
import type { TransactionFormData } from '@/types/transaction.types';
import TransactionHistoryModal from '../components/TransactionHistoryModal';
import TransactionCards from '../components/TransactionCards';
import FilterModal from '../components/FilterModal';
import { hideBelowFrom } from '../components/HideSmallAmounts';
import { QuickFilterChips, type FilterPatch } from '../components/QuickFilterChips';
import { SLUG_KEY, idsToSlugs, slugsToIds } from '../utils/filterSlugs';

/** Transaction filters kept in the URL. */
const FILTER_KEYS = [
  'type',
  'accountId',
  'accountIds',
  'account',
  'uncategorized',
  'categoryId',
  'category',
  'tagId',
  'startDate',
  'endDate',
  'minAmount',
  'maxAmount',
];
const TRANSACTIONS_PAGE_SIZE = 50;
/** Filters that have their own quick chip, so they aren't repeated as removable chips. */
const QUICK_FILTER_KEYS = new Set([
  'type',
  'accountId',
  'accountIds',
  'categoryId',
  'startDate',
  'endDate',
]);
import FileUploadModal from '../components/FileUploadModal';
import { TransactionTable } from '../components/TransactionTable';
import TransactionDetailDrawer from '../components/TransactionDetailDrawer';
import { LinkTransactionModal } from '../components/LinkTransactionModal';
import { SplitTransactionModal } from '../components/SplitTransactionModal';
import type { AiSyncState } from '@/features/statement-sync/pages/AiSyncPage';
import type { AiSyncMode } from '@/features/statement-sync/components/AiSyncWorkspace';
import { AiBulkEditPanel } from '../components/AiBulkEditPanel';
import { TradingModal } from '../components/TradingModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useUrlParams } from '@/hooks/useUrlParams';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { UsageLimitBanner } from '@/components/feature-gate';
import { StatusBar, StatusBarItem } from '@/components/ui/StatusBar';
import { useCurrency } from '@/hooks/useCurrency';
import { useTransactionNavigation } from '../hooks/useTransactionNavigation';
import { PageHeader } from '@/components/ui/PageHeader';
import { extractArrayData } from '@/utils/response';
import { hasNoDataYet } from '@/lib/utils';
import type { Account, Category, Transaction } from '@/types/entities';
import { useDeleteTransaction } from '../hooks/useTransactionMutations';

interface ModalState {
  historyTransaction: Transaction | null;
  linkTransaction: Transaction | null;
  isFileUploadOpen: boolean;
  isTradingOpen: boolean;
}

export default function TransactionsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isTableEditing, setIsTableEditing] = useState(false);
  const [modals, setModals] = useState<ModalState>({
    historyTransaction: null,
    linkTransaction: null,
    isFileUploadOpen: false,
    isTradingOpen: false,
  });
  const isMobile = useIsMobile();
  const { handleTransactionClick } = useTransactionNavigation();

  // Use the new useUrlParams hook for query parameters
  const { getParam, getParams, setParam, setParams, removeParam, removeParams } = useUrlParams();

  // Detect modal state from URL path
  const isNewModal = location.pathname === '/transactions/new';
  const isEditModal = location.pathname.startsWith('/transactions/edit/');
  const modalMode = isNewModal ? 'new' : isEditModal ? 'edit' : null;
  const transactionId = id;
  // Carried into the new/edit modal routes so closing them returns to the same filtered list.
  // Opening the plain list starts on expenses; links with their own filters, and a later
  // "Clear all", are left alone.
  const defaultedRef = useRef(false);
  useEffect(() => {
    if (defaultedRef.current) return;
    defaultedRef.current = true;
    if (location.pathname === '/transactions' && !location.search) setParam('type', 'expense');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);
  const filterSearch = useMemo(() => {
    const p = new URLSearchParams(location.search);
    p.delete('transactionId');
    const q = p.toString();
    return q ? `?${q}` : '';
  }, [location.search]);
  // Account to preselect when opening the "new transaction" form, passed via router state
  // (not a URL query param) so it never becomes part of the persisted list filters.
  const newTransactionState = location.state as {
    defaultAccountId?: string;
    prefill?: Partial<TransactionFormData>;
  } | null;
  const newTransactionDefaultAccountId = newTransactionState?.defaultAccountId;

  const filterMode = getParam('filter'); // 'open' to show filters
  const searchTerm = getParam('search');
  const selectedTransactionId = getParam('transactionId');
  const splitTransactionId = getParam('splitTransactionId');

  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });
  const accountList = useMemo(() => extractArrayData<Account>(accounts as any), [accounts]);
  const categoryList = useMemo(() => extractArrayData<Category>(categories as any), [categories]);
  const { data: tags } = useTags();
  const tagList = useMemo(() => extractArrayData<Tag>(tags as any), [tags]);
  const listsLoaded = Boolean(accounts && categories);

  // Parse filters from URL; ?account=/?category= hold names, turned back into ids here.
  const filters = useMemo(() => {
    const { account, category, ...f } = getParams(FILTER_KEYS);
    if (account) f.accountIds = slugsToIds(account, accountList);
    if (category) f.categoryId = slugsToIds(category, categoryList);
    return f;
  }, [getParams, accountList, categoryList]);
  const singleAccountId =
    filters.accountIds && !filters.accountIds.includes(',') ? filters.accountIds : undefined;
  const needsLists = Boolean(getParam('account') || getParam('category'));

  // Show account/category filters in the URL by name; pickers and links still write ids,
  // which are swapped for names (in place, no extra history entry) once the lists load.
  useEffect(() => {
    if (!listsLoaded) return;
    const accountIds = getParam('accountIds') || getParam('accountId');
    const categoryId = getParam('categoryId');
    if (!accountIds && !categoryId) return;
    setParams(
      {
        ...(accountIds && { account: idsToSlugs(accountIds, accountList) }),
        ...(categoryId && { category: idsToSlugs(categoryId, categoryList) }),
      },
      { removeKeys: Object.keys(SLUG_KEY), replaceHistory: true },
    );
  }, [listsLoaded, getParam, setParams, accountList, categoryList]);

  // Saved "hide transactions below X" preference (0 = show all).
  const { data: settings, isLoading: settingsLoading } = useUserSettings();
  const hideBelow = hideBelowFrom(settings?.preferences);

  const {
    data: transactionPages,
    isLoading,
    isFetching,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ['transactions', 'list', filters, searchTerm, hideBelow],
    queryFn: ({ pageParam }) =>
      transactionsApi.getAll({
        ...filters,
        search: searchTerm || undefined,
        hideBelow: hideBelow || undefined,
        limit: TRANSACTIONS_PAGE_SIZE,
        offset: pageParam,
      }),
    initialPageParam: 0,
    // The API returns a bare array, so a full page means there may be more.
    getNextPageParam: (lastPage, allPages) =>
      extractArrayData(lastPage).length === TRANSACTIONS_PAGE_SIZE
        ? allPages.length * TRANSACTIONS_PAGE_SIZE
        : undefined,
    // Wait for the preference so the list doesn't flash small rows then hide them, and for
    // the lists that turn filter names into ids.
    enabled: !settingsLoading && (listsLoaded || !needsLists),
  });
  const transactions = useMemo(
    () => transactionPages?.pages.flatMap((page) => extractArrayData(page)),
    [transactionPages],
  );

  // Load the next page when the sentinel below the list scrolls into view.
  const loadMoreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) fetchNextPage();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, transactions]);

  const budgetCategoryId = filters.categoryId?.includes(',') ? undefined : filters.categoryId;

  // Budget context for the status bar — only fetched (and only shown) when the list is
  // filtered down to a single category, since a budget comparison is only meaningful then.
  const { data: categoryBudgets } = useQuery({
    queryKey: ['budgets', 'byCategory', budgetCategoryId],
    queryFn: () => budgetsApi.getAll({ categoryId: budgetCategoryId }),
    enabled: !!budgetCategoryId,
  });

  // Check if user has email connections
  const { connections: emailConnections, syncAll, isSyncing } = useEmailConnectionsManagement();

  const hasEmailConnections = (emailConnections?.length || 0) > 0;

  // Fetch selected transaction for edit mode
  const { data: selectedTransactionData } = useTransactionById(transactionId!);

  const { data: drawerTransactionData } = useTransactionById(selectedTransactionId!);

  const { data: splitTransactionData } = useTransactionById(splitTransactionId!);

  const deleteTransaction = useDeleteTransaction();

  const bulkDeleteMutation = useMutation({
    mutationFn: transactionsApi.bulkDelete,
    onSuccess: () => {
      invalidateTransactionData(queryClient);
      setSelectedIds([]);
    },
  });

  const unmergeMutation = useMutation({
    mutationFn: transactionsApi.unmergeTransaction,
    onSuccess: () => {
      invalidateTransactionData(queryClient);
      queryClient.invalidateQueries({ queryKey: ['duplicates'] });
      toast.success('Transaction unmerged successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to unmerge transaction');
    },
  });

  const addAttachmentMutation = useMutation({
    mutationFn: ({ id, files }: { id: string; files: FileList }) => {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append('files', file);
      });
      return transactionsApi.addAttachments(id, formData);
    },
    onSuccess: () => {
      invalidateTransactionData(queryClient);
      toast.success('Attachments uploaded successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to upload attachments');
    },
  });

  const handleRowClick = (transaction: any) => {
    // Use the navigation hook to handle click - navigates to source if available
    handleTransactionClick(transaction.id, () => {
      setParam('transactionId', transaction.id);
    });
  };

  const handleCloseModal = () => {
    navigate('/transactions' + filterSearch);
  };

  const handleCloseDrawer = () => {
    removeParam('transactionId');
  };

  const handleOpenFilterModal = () => {
    setParam('filter', 'open');
  };

  const handleCloseFilterModal = () => {
    removeParam('filter');
  };

  const handleApplyFilters = (newFilters: any) => {
    // Convert filters to the right format
    const cleanedFilters: Record<string, string | null> = {};
    Object.entries(newFilters).forEach(([key, value]) => {
      cleanedFilters[key] = value ? String(value) : null;
    });

    // Set all new filters and remove 'filter' modal param and old filter keys in one operation
    setParams(cleanedFilters, { removeKeys: ['filter', ...FILTER_KEYS] });
  };

  const handleSearchChange = (value: string) => {
    setParam('search', value || null);
  };

  const handleRemoveFilter = (key: string) => {
    removeParam(key);
  };

  const handleClearAllFilters = () => {
    removeParams(FILTER_KEYS);
  };

  const handleDelete = async (id: string) => {
    confirm({
      title: 'Delete Transaction',
      message: 'Are you sure you want to delete this transaction? This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteTransaction.mutateAsync(id);
        removeParam('transactionId');
      },
    });
  };

  const handleBulkDelete = async () => {
    confirm({
      title: 'Delete Transactions',
      message: `Are you sure you want to delete ${selectedIds.length} transactions? This action cannot be undone.`,
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await bulkDeleteMutation.mutateAsync(selectedIds);
      },
    });
  };

  const handleBulkVerify = async () => {
    if (selectedIds.length === 0) return;
    try {
      await Promise.all(
        selectedIds.map((id) =>
          transactionsApi.update(id, { reviewRequired: false, status: 'confirmed' }),
        ),
      );
      invalidateTransactionData(queryClient);
      toast.success(
        `${selectedIds.length} transaction${selectedIds.length > 1 ? 's' : ''} verified`,
      );
      setSelectedIds([]);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to verify transactions');
    }
  };

  const handleUnmerge = async (id: string) => {
    confirm({
      title: 'Unmerge Transaction',
      message:
        'Are you sure you want to unmerge this transaction? It will be restored to your transaction list.',
      variant: 'warning',
      confirmLabel: 'Unmerge',
      onConfirm: async () => {
        await unmergeMutation.mutateAsync(id);
      },
    });
  };

  const handleHistory = (transaction: any) => {
    setModals((prev) => ({ ...prev, historyTransaction: transaction }));
  };

  const handleCloseHistory = () => {
    setModals((prev) => ({ ...prev, historyTransaction: null }));
  };

  const handleBulkUpdate = async (changes: { id: string; data: Record<string, any> }[]) => {
    try {
      const versionById = new Map(
        transactionData.map((transaction: any) => [transaction.id, transaction.version]),
      );

      await Promise.all(
        changes.map(({ id, data }) =>
          transactionsApi.update(id, {
            ...data,
            version: data.version ?? versionById.get(id),
          }),
        ),
      );
      invalidateTransactionData(queryClient);
      toast.success(
        `${changes.length} transaction${changes.length > 1 ? 's' : ''} updated successfully`,
      );
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update transactions');
      throw error;
    }
  };

  const handleAddAttachment = async (id: string, files: FileList) => {
    await addAttachmentMutation.mutateAsync({ id, files });
  };

  const handleOpenSplit = (transaction: any) => {
    setParam('splitTransactionId', transaction.id);
  };

  const handleCloseSplit = () => {
    removeParam('splitTransactionId');
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories?.find((c: any) => c.id === categoryId);
    return category?.name || 'Uncategorized';
  };

  const getAccountName = (accountId: string) => {
    const accountList = extractArrayData(accounts as any) as Array<{ id: string; name: string }>;
    const account = accountList.find((a) => a.id === accountId);
    return account?.name || 'Unknown';
  };

  const { formatLocale } = useCurrency();

  const activeFiltersCount = useMemo(
    () =>
      Object.keys(filters).filter((key) => filters[key] !== undefined && filters[key] !== '')
        .length,
    [filters],
  );

  // Calculate metrics for status bar
  const transactionData = extractArrayData(transactions);
  const selectedTransactions = transactionData.filter((t: any) => selectedIds.includes(t.id));
  const openAiSync = (mode: AiSyncMode) =>
    navigate(`/transactions/ai-sync?mode=${mode}`, {
      state: {
        transactions: selectedIds.length > 0 ? selectedTransactions : transactionData,
      } satisfies AiSyncState,
    });

  const canClearFilters = Boolean(searchTerm) || activeFiltersCount > 0;
  const isFiltered = canClearFilters || hideBelow > 0;
  const hasNoTransactions = hasNoDataYet(isLoading, isFiltered, transactionData.length);
  const unverifiedCount = transactionData.filter((t) => t.reviewRequired).length;

  // The one budget (if any) covering the filtered category *right now* — a budget list can
  // hold past/future periods for the same category, so this isn't just "the first result".
  const activeCategoryBudget = useMemo(() => {
    if (!budgetCategoryId) return null;
    const list = extractArrayData(categoryBudgets) as any[];
    const now = new Date();
    return (
      list.find((b) => {
        const isCategoryScoped = b.scope === 'category' || b.type === 'category';
        if (!isCategoryScoped) return false;
        const start = b.startDate ? new Date(b.startDate) : null;
        const end = b.endDate ? new Date(b.endDate) : null;
        if (start && now < start) return false;
        if (end && now > end) return false;
        return true;
      }) || null
    );
  }, [categoryBudgets, budgetCategoryId]);

  const statusBarItems = useMemo(() => {
    const items: StatusBarItem[] = [
      {
        id: 'count',
        label: 'Transactions',
        value: transactionData.length,
        icon: DollarSign,
        color: 'hsl(var(--primary))',
        details: [
          { label: 'Total Transactions', value: transactionData.length },
          {
            label: 'Income Count',
            value: transactionData.filter((t: any) => t.type === 'income').length,
          },
          {
            label: 'Expense Count',
            value: transactionData.filter((t: any) => t.type === 'expense').length,
          },
        ],
      },
    ];

    // Only worth a line when there's something to review — "Unverified: 0" is noise.
    if (unverifiedCount > 0) {
      items.push({
        id: 'unverified',
        label: 'Unverified',
        value: unverifiedCount,
        icon: AlertCircle,
        color: 'hsl(var(--warning))',
        details: [{ label: 'Needs review', value: unverifiedCount }],
      });
    }

    // Category spend vs. budget — only shown when the list is filtered to one category AND
    // that category has a budget covering the current period, so it's always a real comparison.
    if (activeCategoryBudget) {
      const spent = Number(activeCategoryBudget.spent || 0);
      const amount = Number(activeCategoryBudget.amount || 0);
      const pct = amount > 0 ? Math.round((spent / amount) * 100) : 0;
      const categoryName = getCategoryName(budgetCategoryId as string);
      const overBudget = amount > 0 && spent > amount;

      items.push({
        id: 'category-budget',
        label: `${categoryName} budget`,
        value: `${formatLocale(spent)} / ${formatLocale(amount)} (${pct}%)`,
        icon: overBudget ? TrendingDown : Target,
        color: overBudget ? 'hsl(var(--destructive))' : 'hsl(var(--success))',
        details: [
          { label: 'Spent', value: formatLocale(spent) },
          { label: 'Budget', value: formatLocale(amount) },
          { label: 'Remaining', value: formatLocale(Math.max(amount - spent, 0)) },
          { label: 'Status', value: overBudget ? 'Over budget' : 'On track' },
        ],
      });
    }

    return items;
  }, [transactionData, unverifiedCount, activeCategoryBudget, budgetCategoryId, formatLocale]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Usage Limit Warning */}
      <UsageLimitBanner resource="maxTransactionsPerMonth" />

      {/* Page Header - Single Row - hidden on mobile when there's nothing to search/filter yet,
          so the empty state below is the only place offering to add the first transaction */}
      {(!hasNoTransactions || !isMobile) && (
        <PageHeader
          showSearch={true}
          searchValue={searchTerm || ''}
          onSearchChange={handleSearchChange}
          searchPlaceholder="Search transactions..."
          customRight={
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={handleOpenFilterModal} variant="outline" size="sm">
                <Filter className="h-4 w-4" aria-hidden="true" />
                <span className="hidden xs:inline">Filters</span>
                {activeFiltersCount + (hideBelow > 0 ? 1 : 0) > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs text-primary-foreground">
                    {activeFiltersCount + (hideBelow > 0 ? 1 : 0)}
                  </span>
                )}
              </Button>

              {hasEmailConnections && (
                <Button
                  onClick={() => syncAll()}
                  disabled={isSyncing}
                  variant="outline"
                  size="sm"
                  className={isSyncing ? 'animate-spin' : ''}
                >
                  {isSyncing ? <RefreshCw className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                  Sync Emails
                </Button>
              )}

              <div className="inline-flex">
                <Button
                  onClick={() =>
                    navigate(`/transactions/new${filterSearch}`, {
                      state: singleAccountId ? { defaultAccountId: singleAccountId } : undefined,
                    })
                  }
                  variant="default"
                  size="sm"
                  className="rounded-r-none"
                >
                  <Plus className="h-4 w-4" />
                  Add Transaction
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="default"
                      size="sm"
                      className="rounded-l-none border-l border-primary-foreground/20 px-2"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => setModals((prev) => ({ ...prev, isFileUploadOpen: true }))}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Import Invoice
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openAiSync('files')}>
                      <Sparkles className="mr-2 h-4 w-4" />
                      AI sync &amp; edit
                    </DropdownMenuItem>
                    {!isMobile && (
                      <DropdownMenuItem onClick={() => setIsTableEditing((on) => !on)}>
                        <PenLine className="mr-2 h-4 w-4" />
                        {isTableEditing ? 'Done editing table' : 'Edit table'}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          }
        />
      )}

      {/* Filter chips: quick dropdowns plus any other active filters */}
      {!hasNoTransactions && (
        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>*]:shrink-0">
          <QuickFilterChips
            filters={filters}
            accounts={accountList}
            categories={categoryList}
            onChange={(patch: FilterPatch) =>
              setParams(patch, { removeKeys: Object.keys(patch).map((k) => SLUG_KEY[k] ?? k) })
            }
          />
          {Object.entries(filters).map(([key, value]: [string, any]) => {
            if (!value || QUICK_FILTER_KEYS.has(key)) return null;
            return (
              <span
                key={key}
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 sm:px-3 py-0.5 sm:py-1 text-xs sm:text-sm text-primary"
              >
                <span className="truncate max-w-[120px] sm:max-w-md">
                  {key === 'tagId'
                    ? `Tag: ${tagList.find((t) => t.id === value)?.name ?? '…'}`
                    : `${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`}
                </span>
                <Button
                  onClick={() => handleRemoveFilter(key)}
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${key} filter`}
                  className="h-4 w-4 p-0 hover:text-primary/80 flex-shrink-0"
                >
                  <X className="h-3 w-3" />
                </Button>
              </span>
            );
          })}
          {activeFiltersCount > 0 && (
            <Button
              onClick={handleClearAllFilters}
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs sm:text-sm whitespace-nowrap"
            >
              Clear all
            </Button>
          )}
          <Button
            onClick={() => clearAllCache(queryClient)}
            variant="ghost"
            size="icon"
            aria-label="Clear cache and refresh"
            title="Clear cache and refresh"
            className="ml-auto h-7 w-7 text-muted-foreground"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      )}

      {/* Bulk actions: a sticky bar on phones (long-press a row to select), inline on desktop */}
      {selectedIds.length > 0 && (
        <div className="sticky top-0 z-20 -mx-4 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur sm:static sm:mx-0 sm:rounded-lg sm:border-0 sm:bg-primary/10 sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-foreground">
              {selectedIds.length} selected
            </span>
            <Button
              onClick={() => setSelectedIds([])}
              variant="ghost"
              size="sm"
              aria-label="Clear selection"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Cancel</span>
            </Button>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
            {[
              {
                label: 'Invest',
                icon: TrendingUp,
                onClick: () => setModals((prev) => ({ ...prev, isTradingOpen: true })),
                title:
                  'Money put into an investment or sent to / received from a broker: a transfer, not income or expense',
              },
              { label: 'Verify', icon: ShieldCheck, onClick: handleBulkVerify },
              { label: 'Delete', icon: Trash2, onClick: handleBulkDelete, danger: true },
            ].map(({ label, icon: Icon, onClick, title, danger }) => (
              <Button
                key={label}
                onClick={onClick}
                variant="outline"
                title={title}
                className={`h-auto flex-col gap-1 px-1 py-2 text-xs sm:h-9 sm:flex-row sm:px-3 sm:text-sm ${
                  danger ? 'text-destructive hover:bg-destructive/10' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Button>
            ))}
          </div>
          {/* Prompt → Run with AI → red/green diff, for the selected rows only. */}
          <section
            aria-label="AI edit"
            className="mt-3 rounded-lg border border-border bg-card p-3"
          >
            <AiBulkEditPanel
              key={selectedIds.join(',')}
              compact
              transactions={selectedTransactions}
              categories={extractArrayData(categories as any)}
              onApplied={() => setSelectedIds([])}
            />
          </section>
        </div>
      )}

      {/* Transactions - Switch between Inline Table (desktop) and Cards (mobile) */}
      {!isLoading && transactionData.length === 0 && !isTableEditing ? (
        isFiltered ? (
          <EmptyState
            size="sm"
            title="No matching transactions"
            description={
              canClearFilters
                ? 'Nothing matches your search or filters.'
                : 'Small amounts are hidden. Change that in Filters.'
            }
            action={
              canClearFilters
                ? {
                    label: 'Clear search and filters',
                    onClick: () => removeParams([...FILTER_KEYS, 'search']),
                    variant: 'outline',
                  }
                : { label: 'Open filters', onClick: handleOpenFilterModal, variant: 'outline' }
            }
          />
        ) : (
          <EmptyState
            size="sm"
            title="No transactions yet"
            description="Add your first transaction to get started."
            action={{
              label: 'Add Your First Transaction',
              onClick: () =>
                navigate(`/transactions/new${filterSearch}`, {
                  state: singleAccountId ? { defaultAccountId: singleAccountId } : undefined,
                }),
            }}
            fullPage={isMobile}
          />
        )
      ) : isMobile ? (
        <TransactionCards
          transactions={transactions || []}
          getCategoryName={getCategoryName}
          getAccountName={getAccountName}
          onRowClick={handleRowClick}
          selectedIds={selectedIds}
          onToggleSelect={handleSelectOne}
        />
      ) : (
        <TransactionTable
          transactions={transactions || []}
          accounts={extractArrayData(accounts)}
          categories={categories || []}
          defaultAccountId={singleAccountId}
          onRowClick={handleRowClick}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          loading={isLoading}
          editing={isTableEditing}
        />
      )}
      <div ref={loadMoreRef} className="h-1" />
      {isFetchingNextPage && (
        <p className="py-3 text-center text-sm text-muted-foreground">Loading more…</p>
      )}
      <TransactionModal
        transaction={modalMode === 'edit' ? selectedTransactionData : null}
        isOpen={!!modalMode}
        onClose={handleCloseModal}
        onImportClick={() => setModals((prev) => ({ ...prev, isFileUploadOpen: true }))}
        defaultAccountId={isNewModal ? newTransactionDefaultAccountId : undefined}
        prefill={isNewModal ? newTransactionState?.prefill : undefined}
      />

      <FilterModal
        filters={filters}
        hideBelow={hideBelow}
        isOpen={filterMode === 'open'}
        onApply={handleApplyFilters}
        onClose={handleCloseFilterModal}
      />

      {modals.historyTransaction && (
        <TransactionHistoryModal
          transaction={modals.historyTransaction}
          isOpen={!!modals.historyTransaction}
          onClose={handleCloseHistory}
        />
      )}

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />

      <FileUploadModal
        isOpen={modals.isFileUploadOpen}
        onClose={() => setModals((prev) => ({ ...prev, isFileUploadOpen: false }))}
      />

      <TransactionDetailDrawer
        transaction={drawerTransactionData}
        open={!!selectedTransactionId}
        onClose={handleCloseDrawer}
        onEdit={(transaction) => navigate(`/transactions/edit/${transaction.id}${filterSearch}`)}
        onDelete={handleDelete}
        onHistory={handleHistory}
        onUnmerge={handleUnmerge}
        onAddRefund={(purchase) =>
          navigate(`/transactions/new${filterSearch}`, {
            state: {
              defaultAccountId: purchase.accountId,
              prefill: {
                type: 'refund',
                refundOfTransactionId: purchase.id,
                description: `Cashback: ${purchase.description}`,
                categoryId: purchase.categoryId || '',
                accountId: purchase.accountId,
                currency: purchase.currency,
              },
            },
          })
        }
        onLink={(transaction) => setModals((prev) => ({ ...prev, linkTransaction: transaction }))}
        onSplit={handleOpenSplit}
      />

      {/* Link Transaction Modal */}
      <LinkTransactionModal
        isOpen={!!modals.linkTransaction}
        onClose={() => setModals((prev) => ({ ...prev, linkTransaction: null }))}
        transaction={modals.linkTransaction}
      />

      {modals.isTradingOpen && (
        <TradingModal
          isOpen
          onClose={() => setModals((prev) => ({ ...prev, isTradingOpen: false }))}
          transactions={selectedTransactions}
          accounts={extractArrayData(accounts)}
          onDone={() => {
            setModals((prev) => ({ ...prev, isTradingOpen: false }));
            setSelectedIds([]);
          }}
        />
      )}

      <SplitTransactionModal
        isOpen={!!splitTransactionId}
        onClose={handleCloseSplit}
        transaction={splitTransactionData ?? null}
      />

      {/* Excel-style Status Bar */}
      {transactionData.length > 0 && !isMobile && <StatusBar items={statusBarItems} />}
    </div>
  );
}
