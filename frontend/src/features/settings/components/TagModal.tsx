import { tagsApi } from '@services/api';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import { getTagFormConfig, TagFormData } from '../../tags/config/tagFormConfig';

interface TagModalProps {
  tag?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function TagModal({ tag, isOpen, onClose }: TagModalProps) {
  return (
    <EntityCrudModal<TagFormData>
      entity={tag}
      isOpen={isOpen}
      onClose={onClose}
      formConfig={getTagFormConfig(tag)}
      api={{
        create: tagsApi.create,
        update: (id, data) => tagsApi.update(String(id), data),
      }}
      queryKey={['tags']}
      entityName="Tag"
      size="md"
    />
  );
}
