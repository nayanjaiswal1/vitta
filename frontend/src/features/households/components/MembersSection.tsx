import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useMembers, useRemoveMember, useSuspendMember, useUnsuspendMember } from '../hooks/useHouseholds';
import { HouseholdRole } from '../types';
import { MoreVertical, Crown, Shield, User, UserX, Ban, Play } from 'lucide-react';
import EditMemberRoleDialog from './EditMemberRoleDialog';

interface MembersSectionProps {
  householdId: string;
  isAdmin: boolean;
}

const ROLE_ICONS = {
  [HouseholdRole.OWNER]: Crown,
  [HouseholdRole.CO_ADMIN]: Shield,
  [HouseholdRole.ADULT_MEMBER]: User,
  [HouseholdRole.TEEN]: User,
  [HouseholdRole.CHILD]: User,
  [HouseholdRole.GUEST]: User,
};

const ROLE_COLORS = {
  [HouseholdRole.OWNER]: 'bg-warning/10 text-warning',
  [HouseholdRole.CO_ADMIN]: 'bg-primary/10 text-primary',
  [HouseholdRole.ADULT_MEMBER]: 'bg-muted text-muted-foreground',
  [HouseholdRole.TEEN]: 'bg-info/10 text-info',
  [HouseholdRole.CHILD]: 'bg-success/10 text-success',
  [HouseholdRole.GUEST]: 'bg-accent text-accent-foreground',
};

export default function MembersSection({ householdId, isAdmin }: MembersSectionProps) {
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<string | null>(null);

  const { data: members, isLoading } = useMembers(householdId);
  const removeMutation = useRemoveMember(householdId);
  const suspendMutation = useSuspendMember(householdId);
  const unsuspendMutation = useUnsuspendMember(householdId);

  const handleRemoveMember = async () => {
    if (memberToRemove) {
      await removeMutation.mutateAsync(memberToRemove);
      setRemoveDialogOpen(false);
      setMemberToRemove(null);
    }
  };

  const handleSuspendMember = async (memberId: string) => {
    await suspendMutation.mutateAsync({ memberId });
  };

  const handleUnsuspendMember = async (memberId: string) => {
    await unsuspendMutation.mutateAsync(memberId);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-6 text-center text-muted-foreground">
          Loading members...
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members?.map((member) => {
              const RoleIcon = ROLE_ICONS[member.role];
              const isOwner = member.role === HouseholdRole.OWNER;

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {member.user?.firstName || member.user?.lastName
                            ? `${member.user.firstName} ${member.user.lastName}`.trim()
                            : member.user?.email}
                        </span>
                        {member.isSuspended && (
                          <Badge variant="destructive">Suspended</Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {member.user?.email}
                      </div>
                    </div>
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[member.role]}`}>
                      <RoleIcon className="h-3.5 w-3.5" />
                      {member.role.replace('_', ' ')}
                    </div>
                  </div>

                  {isAdmin && !isOwner && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMember(member.id);
                            setEditDialogOpen(true);
                          }}
                        >
                          <Shield className="h-4 w-4 mr-2" />
                          Change Role
                        </DropdownMenuItem>
                        {member.isSuspended ? (
                          <DropdownMenuItem
                            onClick={() => handleUnsuspendMember(member.id)}
                          >
                            <Play className="h-4 w-4 mr-2" />
                            Unsuspend
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            onClick={() => handleSuspendMember(member.id)}
                          >
                            <Ban className="h-4 w-4 mr-2" />
                            Suspend
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => {
                            setMemberToRemove(member.id);
                            setRemoveDialogOpen(true);
                          }}
                        >
                          <UserX className="h-4 w-4 mr-2" />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              );
            })}

            {(!members || members.length === 0) && (
              <div className="text-center py-6 text-muted-foreground">
                No members yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Member Role Dialog */}
      {selectedMember && (
        <EditMemberRoleDialog
          householdId={householdId}
          memberId={selectedMember}
          open={editDialogOpen}
          onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) setSelectedMember(null);
          }}
        />
      )}

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this member from the household?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveMember}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
