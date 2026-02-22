import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { categoriesApi, api } from '@services/api';
import { Plus, Edit, Trash2, ChevronRight, Sparkles } from 'lucide-react';
import CategoryModal from './CategoryModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@stores/authStore';

export default function CategoriesTab() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  const { data: categoriesResponse, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const categories = Array.isArray(categoriesResponse)
    ? categoriesResponse
    : categoriesResponse?.data || [];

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

  const handleEdit = (category: any) => {
    setSelectedCategory(category);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, name: string) => {
    confirm({
      title: 'Delete Category',
      message: `Are you sure you want to delete the category "${name}"? This action cannot be undone.`,
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteMutation.mutateAsync(id);
      },
    });
  };

  const renderCategories = (parentId: string | null = null, level: number = 0) => {
    const filtered = Array.isArray(categories)
      ? categories.filter((c: any) => {
          // Handle null, undefined, and empty string as "no parent"
          const categoryParentId = c.parentId || null;
          const searchParentId = parentId || null;
          return categoryParentId === searchParentId;
        })
      : [];

    return filtered.map((category: any) => (
      <div key={category.id}>
        <div
          className="flex items-center justify-between py-4 px-4 hover:bg-accent/50 transition-colors cursor-pointer group"
          style={{ paddingLeft: `${16 + level * 24}px` }}
          onClick={() => navigate(`/categories/${category.id}`)}
        >
          <div className="flex items-center gap-3 flex-1">
            {level > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            <div
              className="h-5 w-5 rounded-full flex-shrink-0 ring-2 ring-offset-2 ring-offset-background ring-transparent"
              style={{ backgroundColor: category.color || '#3B82F6' }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-foreground truncate">{category.name}</p>
                {category.isReadOnly && (
                  <span className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded-md">
                    Default
                  </span>
                )}
              </div>
              <div className="flex gap-2 text-xs text-muted-foreground">
                <span className="capitalize">{category.type}</span>
                {category.icon && <span>• {category.icon}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-1 flex-shrink-0 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {!category.isReadOnly && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(category);
                  }}
                  className="p-2 text-primary hover:bg-primary/10 rounded-md transition-colors"
                  aria-label="Edit category"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(category.id, category.name);
                  }}
                  className="p-2 text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                  aria-label="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
        {renderCategories(category.id, level + 1)}
      </div>
    ));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Categories</h2>
          <p className="text-sm text-muted-foreground">
            Organize your transactions with categories
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {isAdmin && categories?.length === 0 && (
            <button
              onClick={() => seedCategoriesMutation.mutate()}
              disabled={seedCategoriesMutation.isPending}
              className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 text-sm font-medium text-white hover:from-purple-700 hover:to-blue-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">
                {seedCategoriesMutation.isPending ? 'Creating...' : 'Create Default Categories'}
              </span>
              <span className="sm:hidden">
                {seedCategoriesMutation.isPending ? 'Creating...' : 'Seed Defaults'}
              </span>
            </button>
          )}
          <button
            onClick={() => {
              setSelectedCategory(null);
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading categories...</p>
          </div>
        </div>
      ) : !categories || categories?.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/50 p-12 text-center">
          <p className="text-muted-foreground">No categories yet. Add your first category!</p>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-border bg-card divide-y divide-border">
          {renderCategories()}
        </div>
      )}

      <CategoryModal
        isOpen={isModalOpen}
        category={selectedCategory}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedCategory(null);
        }}
      />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
