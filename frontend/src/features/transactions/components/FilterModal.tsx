import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { accountsApi, categoriesApi } from '@services/api';
import { useTags } from '@/features/tags/hooks/useTags';
import Modal from '@components/ui/Modal';
import { FilterForm } from '@/components/form/FilterForm';
import { getFilterFormConfig, FilterFormData } from '../config/filterFormConfig';
import { extractArrayData } from '@/utils/response';

interface FilterModalProps {
  filters: any;
  isOpen: boolean;
  onApply: (filters: any) => void;
  onClose: () => void;
}

export default function FilterModal({ filters, isOpen, onApply, onClose }: FilterModalProps) {
  const { data: accounts } = useQuery({
    queryKey: ['accounts'],
    queryFn: accountsApi.getAll,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.getAll,
  });

  const { data: tags } = useTags();

  const formConfig = getFilterFormConfig(
    extractArrayData(accounts),
    Array.isArray(categories) ? categories : [],
    Array.isArray(tags) ? tags : [],
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Filter Transactions"
      description="Apply filters to find specific transactions"
      size="xl"
    >
      <FilterForm config={formConfig} onApply={onApply} onClose={onClose} initialValues={filters} />
    </Modal>
  );
}
