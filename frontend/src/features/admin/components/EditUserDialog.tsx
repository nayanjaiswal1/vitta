import type { AdminUser } from '@/types/auth.types';
import { Dialog } from './Dialog';
import { FormInput } from '@/components/ui/form-input';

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
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Edit User Role"
      onSave={onSave}
      saveLoading={saving}
    >
      {user && (
        <>
          <p className="text-sm text-muted-foreground mb-4">
            {user.firstName} {user.lastName} ({user.email})
          </p>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Role</label>
            <select
              value={role}
              onChange={(e) => onRoleChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
        </>
      )}
    </Dialog>
  );
};
