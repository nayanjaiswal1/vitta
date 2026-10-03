import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { Button, Select } from '@/design-system';
import { HouseholdRole } from '@/types/group.types';
import { useUpdateMemberRole } from '../hooks/useHouseholds';

interface EditMemberRoleDialogProps {
  householdId: string;
  memberId: string;
  currentRole: HouseholdRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Ownership isn't handed over from here, so the owner role isn't offered. */
const ASSIGNABLE_ROLES = Object.values(HouseholdRole).filter((r) => r !== HouseholdRole.OWNER);

export default function EditMemberRoleDialog({
  householdId,
  memberId,
  currentRole,
  open,
  onOpenChange,
}: EditMemberRoleDialogProps) {
  const [role, setRole] = useState(currentRole);
  const updateRole = useUpdateMemberRole(householdId);

  const save = async () => {
    await updateRole.mutateAsync({ memberId, data: { role } });
    onOpenChange(false);
  };

  return (
    <Modal
      isOpen={open}
      onClose={() => onOpenChange(false)}
      title="Change role"
      size="sm"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={save} disabled={role === currentRole || updateRole.isPending}>
            Save
          </Button>
        </>
      }
    >
      <Select
        fullWidth
        aria-label="Role"
        value={role}
        onValueChange={(v) => setRole(v as HouseholdRole)}
      >
        {ASSIGNABLE_ROLES.map((r) => (
          <option key={r} value={r} className="capitalize">
            {r.replace('_', ' ').toLowerCase()}
          </option>
        ))}
      </Select>
    </Modal>
  );
}
