import { useNavigate } from 'react-router-dom';
import { tagsApi } from '@services/api';
import { Plus, Edit, Trash2 } from 'lucide-react';
import TagModal from './TagModal';
import { useConfirm } from '@/hooks/useConfirm';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useDeleteTag } from '@/features/tags/hooks/useTagMutations';
import { useEntityModal } from '@/hooks/useEntityModal';
import { Button } from '@/design-system';
import { QueryBoundary } from '@/design-system';
import { SettingsSection } from './SettingsSection';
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
    <>
      <SettingsSection
        title={tags?.length ? `${tags.length} tags` : 'Tags'}
        description="Click a tag to see its transactions."
        action={
          <Button onClick={() => tagModal.openCreate()} size="sm">
            <Plus className="h-4 w-4" />
            Add tag
          </Button>
        }
      >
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
            <div className="grid grid-cols-2 gap-2 py-3 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((tag: any) => (
                <div
                  key={tag.id}
                  onClick={() => navigate(`/transactions?tagId=${tag.id}`)}
                  className="group relative flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: tag.color }}
                >
                  <span className="truncate flex-1">{tag.name}</span>
                  <div className="flex items-center gap-1 group-reveal">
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
      </SettingsSection>

      <TagModal isOpen={tagModal.open} tag={tagModal.entity} onClose={tagModal.close} />

      <ConfirmDialog {...confirmState} onClose={closeConfirm} />
    </>
  );
}
