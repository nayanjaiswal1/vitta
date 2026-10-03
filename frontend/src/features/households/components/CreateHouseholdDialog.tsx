import { useNavigate } from 'react-router-dom';
import Modal from '@/components/ui/Modal';
import { useCreateHousehold } from '../hooks/useHouseholds';
import type { CreateHouseholdDto } from '../types';
import { ConfigurableForm } from '@/components/form/ConfigurableForm';
import {
  createHouseholdConfig,
  CreateHouseholdFormData,
} from '@/form-config/createHousehold.config';

interface CreateHouseholdDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateHouseholdDialog({ open, onOpenChange }: CreateHouseholdDialogProps) {
  const navigate = useNavigate();
  const createMutation = useCreateHousehold();

  const onSubmit = async (data: CreateHouseholdFormData) => {
    try {
      const household = await createMutation.mutateAsync(data as CreateHouseholdDto);
      onOpenChange(false);
      navigate(`/households/${household.id}`);
    } catch (error) {
      // Error handled by mutation
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={() => onOpenChange(false)}
      title="Create Household"
      description="Set up a new household to manage finances together with family members."
      size="lg"
    >
      <ConfigurableForm
        config={createHouseholdConfig}
        onSubmit={onSubmit}
        submitLabel="Create Household"
        showCancel
        onCancel={() => onOpenChange(false)}
      />
    </Modal>
  );
}
