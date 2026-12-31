import type { AdminUser } from '@/types/auth.types';
import Modal from '@/components/ui/Modal';
import { Button, selectClassName } from '@/design-system';

interface EditUserDialogProps {
  isOpen: boolean;
  user: AdminUser | null;
  role: string;
  onRoleChange: (role: string) => void;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
}

export const EditUserDialog = ({
  isOpen,
  user,
  role,
  onRoleChange,
  onClose,
  onSave,
  saving,
}: EditUserDialogProps) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit User Role"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </>
      }
    >
      {user && (
        <>
          <p className="text-sm text-muted-foreground mb-4">
            {user.firstName} {user.lastName} ({user.email})
          </p>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Role</label>
            <select
              aria-label="Role"
              value={role}
              onChange={(e) => onRoleChange(e.target.value)}
              className={selectClassName({ className: 'w-full' })}
            >
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
        </>
      )}
    </Modal>
  );
};
