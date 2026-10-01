import { useQuery } from '@tanstack/react-query';
import { accountsApi, categoriesApi } from '@services/api';
import { useTags } from '@/features/tags/hooks/useTags';
import Modal from '@components/ui/Modal';
import { FilterForm } from '@/components/form/FilterForm';
import { getFilterFormConfig } from '../config/filterFormConfig';
import { extractArrayData } from '@/utils/response';
import { HideSmallAmounts } from './HideSmallAmounts';

interface FilterModalProps {
  filters: any;
  /** Saved "hide transactions below" threshold (0 = show all). */
  hideBelow: number;
  isOpen: boolean;
  onApply: (filters: any) => void;
  onClose: () => void;
}

export default function FilterModal({
  filters,
  hideBelow,
  isOpen,
  onApply,
  onClose,
}: FilterModalProps) {
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: tags } = useTags();

  const formConfig = getFilterFormConfig(
    extractArrayData(accounts),
    extractArrayData(categories),
    extractArrayData(tags),
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Filter Transactions"
      description="Apply filters to find specific transactions"
      size="xl"
    >
      <HideSmallAmounts value={hideBelow} />
      <FilterForm config={formConfig} onApply={onApply} onClose={onClose} initialValues={filters} />
    </Modal>
  );
}
