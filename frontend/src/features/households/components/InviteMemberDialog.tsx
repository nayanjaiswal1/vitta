import { useState } from 'react';
import { Button } from '@/design-system';
import Modal from '@/components/ui/Modal';
import { toast } from 'react-hot-toast';
import { createInvitation } from '@/features/households/api/households.api';
import { HouseholdRole } from '@/types/group.types';
import { ConfigurableForm } from '@/components/form/ConfigurableForm';
import { inviteMemberConfig, InviteMemberFormData } from '@/form-config/inviteMember.config';

interface InviteMemberDialogProps {
  householdId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function InviteMemberDialog({
  householdId,
  open,
  onOpenChange,
}: InviteMemberDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async (data: InviteMemberFormData) => {
    setIsLoading(true);
    try {
      await createInvitation(householdId, {
        invitedEmail: data.email,
        invitedRole: HouseholdRole.ADULT_MEMBER,
      });
      toast.success(`Invitation sent to ${data.email}`);
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to send invitation:', error);
      toast.error('Failed to send invitation. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={() => onOpenChange(false)}
      title="Invite Member"
      description="Enter the email address of the person you want to invite to this household."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" form="configurable-form" type="submit" disabled={isLoading}>
            {isLoading ? 'Sending...' : 'Send Invitation'}
          </Button>
        </>
      }
    >
      <ConfigurableForm
        config={inviteMemberConfig}
        onSubmit={onSubmit}
        submitLabel="Send Invitation"
        showCancel={false}
        hideButtons
      />
    </Modal>
  );
}
