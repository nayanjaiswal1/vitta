import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/design-system/Dialog';
import { Button } from '@/components/ui/button';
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create Household</DialogTitle>
          <DialogDescription>
            Set up a new household to manage finances together with family members.
          </DialogDescription>
        </DialogHeader>

        <ConfigurableForm
          config={createHouseholdConfig}
          onSubmit={onSubmit}
          submitLabel="Create Household"
          showCancel={false}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
