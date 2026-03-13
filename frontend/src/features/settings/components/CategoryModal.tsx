import { useQuery } from '@tanstack/react-query';
import { categoriesApi } from '@services/api';
import { EntityCrudModal } from '@components/modals/EntityCrudModal';
import {
  getCategoryFormConfig,
  CategoryFormData,
} from '../../categories/config/categoryFormConfig';
import { useCreateCategory, useUpdateCategory } from '../../categories/hooks/useCategoryMutations';

interface CategoryModalProps {
  category?: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function CategoryModal({ category, isOpen, onClose }: CategoryModalProps) {
  // Fetch all categories for parent dropdown
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  return (
    <EntityCrudModal<CategoryFormData>
      entity={category}
      isOpen={isOpen}
      onClose={onClose}
      formConfig={getCategoryFormConfig(category, categories || [])}
      api={{
        create: (data) => createCategory.mutateAsync(data),
        update: (id, data) => updateCategory.mutateAsync({ id: String(id), data }),
      }}
      queryKey={['categories']}
      entityName="Category"
      size="lg"
    />
  );
}
