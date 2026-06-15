import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/design-system/AlertDialog';
import { Button } from '@/components/ui/button';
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

interface InviteFormData {
  email: string;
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
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Invite Member</AlertDialogTitle>
          <AlertDialogDescription>
            Enter the email address of the person you want to invite to this household.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="py-4">
          <ConfigurableForm
            config={inviteMemberConfig}
            onSubmit={onSubmit}
            submitLabel="Send Invitation"
            cancelLabel="Cancel"
            showCancel={false}
            hideButtons
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => onOpenChange(false)}>
            Cancel
          </AlertDialogCancel>
          <Button form="configurable-form" type="submit" disabled={isLoading}>
            {isLoading ? 'Sending...' : 'Send Invitation'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
