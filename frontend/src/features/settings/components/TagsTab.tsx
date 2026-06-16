import { useNavigate } from 'react-router-dom';
import { tagsApi } from '@services/api';
import { Plus, Edit, Trash2 } from 'lucide-react';
import TagModal from './TagModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useDeleteTag } from '@/features/tags/hooks/useTagMutations';
import { useEntityModal } from '@/hooks/useEntityModal';
import { Button } from '@/components/ui/button';
import { QueryBoundary } from '@/design-system';
import { useQueryArray } from '@/hooks/useQueryArray';

export default function TagsTab() {
  const navigate = useNavigate();
  const { confirmState, confirm, closeConfirm } = useConfirm();
  const tagModal = useEntityModal<any>();

  const {
    data: tags,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQueryArray({
    queryKey: ['tags'],
    queryFn: tagsApi.getAll,
  });

  const deleteTag = useDeleteTag();

  const handleDelete = async (id: string, name: string) => {
    confirm({
      title: 'Delete Tag',
      message: `Are you sure you want to delete the tag "${name}"? This action cannot be undone.`,
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        await deleteTag.mutateAsync(id);
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Tags</h2>
          <p className="text-sm text-muted-foreground">Label and organize your transactions</p>
        </div>
        <Button onClick={() => tagModal.openCreate()} variant="default">
          <Plus className="h-4 w-4" />
          Add Tag
        </Button>
      </div>

      <QueryBoundary
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        data={tags}
        onRetry={refetch}
        loadingMessage="Loading tags..."
        errorTitle="Failed to load tags"
        empty={{ title: 'No tags yet. Add your first tag!' }}
      >
        {(list) => (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {list.map((tag: any) => (
              <div
                key={tag.id}
                onClick={() => navigate(`/tags/${tag.id}`)}
                className="group relative flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-card hover:shadow-card transition-all cursor-pointer"
                style={{ backgroundColor: tag.color }}
              >
                <span className="truncate flex-1">{tag.name}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      tagModal.openEdit(tag);
                    }}
                    variant="ghost"
                    size="icon"
                    aria-label="Edit tag"
                    className="h-6 w-6 hover:bg-white/20"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(tag.id, tag.name);
                    }}
                    variant="ghost"
                    size="icon"
                    aria-label="Delete tag"
                    className="h-6 w-6 hover:bg-white/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </QueryBoundary>

      <TagModal isOpen={tagModal.open} tag={tagModal.entity} onClose={tagModal.close} />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </div>
  );
}
