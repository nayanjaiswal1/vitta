import { tagsApi } from '@services/api';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import { getTagFormConfig, TagFormData } from '../../tags/config/tagFormConfig';
import { useCreateTag, useUpdateTag } from '../../tags/hooks/useTagMutations';

interface TagModalProps {
  tag?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function TagModal({ tag, isOpen, onClose }: TagModalProps) {
  const createTag = useCreateTag();
  const updateTag = useUpdateTag();

  return (
    <EntityCrudModal<TagFormData>
      entity={tag}
      isOpen={isOpen}
      onClose={onClose}
      formConfig={getTagFormConfig(tag)}
      api={{
        create: (data) => createTag.mutateAsync(data),
        update: (id, data) => updateTag.mutateAsync({ id: String(id), data }),
      }}
      queryKey={['tags']}
      entityName="Tag"
      size="md"
    />
  );
}
