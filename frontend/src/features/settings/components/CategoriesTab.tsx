import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { categoriesApi, api, type CategoryUsage } from '@services/api';
import { handleMutationError } from '@/utils/error-handler';
import { Plus, Sparkles } from 'lucide-react';
import CategoryModal from './CategoryModal';
import CategoryList from '@/features/categories/components/CategoryList';
import CategoryToolsModal from '@/features/categories/components/CategoryToolsModal';
import { useCategoryStats } from '@/features/analytics/hooks/useCategoryStats';
import type { CategorySpendStat } from '@/features/categories/components/CategoryList';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@stores/authStore';
import { useEntityModal } from '@/hooks/useEntityModal';
import { Button } from '@/design-system';
import { QueryBoundary } from '@/design-system';
import { SettingsSection } from './SettingsSection';
import { useQueryArray } from '@/hooks/useQueryArray';

// Turns a usage/blockers count object into readable phrases, e.g. ["19 transactions", "2 sub-categories"].
function describeUsage(usage: CategoryUsage): string[] {
  const labels: Array<[number, string, string]> = [
    [usage.transactions, 'transaction', 'transactions'],
    [usage.budgets, 'budget', 'budgets'],
    [usage.reminders, 'reminder', 'reminders'],
    [usage.spendingLimits, 'spending limit', 'spending limits'],
    [usage.children, 'sub-category', 'sub-categories'],
  ];
  return labels
    .filter(([count]) => count > 0)
    .map(([count, singular, plural]) => `${count} ${count === 1 ? singular : plural}`);
}

function joinReadable(parts: string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export default function CategoriesTab() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const categoryModal = useEntityModal<any>();
  const [isToolsOpen, setIsToolsOpen] = useState(false);

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  const {
    data: categories,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQueryArray({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  // This month's spend-by-category, for the real numbers shown alongside each category.
  const { data: categoryStatsRaw } = useCategoryStats();
  const spendStats: CategorySpendStat[] = Array.isArray(categoryStatsRaw)
    ? categoryStatsRaw
    : (categoryStatsRaw as any)?.categories || [];

  const deleteMutation = useMutation({
    mutationFn: categoriesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const seedCategoriesMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/categories/seed');
      return response;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success(data.message || 'Default categories created successfully!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create default categories');
    },
  });

  const handleDelete = async (id: string, name: string) => {
    // Check what's attached before showing a destructive confirm — if the category is
    // still in use, guide the user to fix that first instead of firing the delete and
    // reacting to a 409.
    let usage: CategoryUsage | null = null;
    try {
      usage = await categoriesApi.getUsage(id);
    } catch {
      usage = null; // usage check failed — fall through to the normal delete flow
    }

    const blockingParts = usage ? describeUsage(usage) : [];
    if (blockingParts.length > 0) {
      confirm({
        title: "Can't delete this category yet",
        message: `"${name}" still has ${joinReadable(blockingParts)}. Merge it into another category or reassign/remove those first, then delete it again.`,
        variant: 'info',
        confirmLabel: 'Open Category Tools',
        cancelLabel: 'Close',
        onConfirm: () => {
          setIsToolsOpen(true);
        },
      });
      return;
    }

    confirm({
      title: 'Delete Category',
      message: `Are you sure you want to delete the category "${name}"? This action cannot be undone.`,
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(id);
        } catch (error: any) {
          const blockers = error?.response?.data?.error?.blockers as CategoryUsage | undefined;
          const parts = blockers ? describeUsage(blockers) : [];
          if (parts.length > 0) {
            toast.error(`Can't delete "${name}" — it still has ${joinReadable(parts)}.`);
          } else {
            handleMutationError(error, 'Failed to delete category');
          }
        }
      },
    });
  };

  return (
    <>
      <SettingsSection
        title={categories?.length ? `${categories.length} categories` : 'Categories'}
        description="Click a category to see its transactions and spend."
        action={
          <>
            {isAdmin && categories?.length === 0 && (
              <Button
                onClick={() => seedCategoriesMutation.mutate()}
                disabled={seedCategoriesMutation.isPending}
                variant="outline"
                size="sm"
              >
                <Sparkles className="h-4 w-4" />
                {seedCategoriesMutation.isPending ? 'Creating...' : 'Add defaults'}
              </Button>
            )}
            <Button
              onClick={() => setIsToolsOpen(true)}
              variant="outline"
              size="sm"
              title="Merge duplicates, change icons, and review optional AI suggestions"
            >
              <Sparkles className="h-4 w-4" />
              Tools
            </Button>
            <Button onClick={() => categoryModal.openCreate()} size="sm">
              <Plus className="h-4 w-4" />
              Add category
            </Button>
          </>
        }
      >
        <QueryBoundary
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          data={categories}
          onRetry={refetch}
          loadingMessage="Loading categories..."
          errorTitle="Failed to load categories"
          empty={{ title: 'No categories yet. Add your first category!' }}
        >
          <div className="py-3">
            <CategoryList
              categories={categories}
              onEdit={(category) => categoryModal.openEdit(category)}
              onDelete={handleDelete}
              onOpen={(id) => navigate(`/transactions?categoryId=${id}`)}
              spendStats={spendStats}
            />
          </div>
        </QueryBoundary>
      </SettingsSection>

      <CategoryModal
        isOpen={categoryModal.open}
        category={categoryModal.entity}
        onClose={categoryModal.close}
      />

      <CategoryToolsModal
        isOpen={isToolsOpen}
        onClose={() => setIsToolsOpen(false)}
        categories={categories || []}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </>
  );
}
