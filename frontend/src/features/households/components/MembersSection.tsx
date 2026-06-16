import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, QueryBoundary } from '@/design-system';
import { Badge } from '@/design-system/Badge';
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
import {
  useMembers,
  useRemoveMember,
  useSuspendMember,
  useUnsuspendMember,
} from '../hooks/useHouseholds';
import { HouseholdRole } from '@/types/group.types';
import { Crown, User, Shield } from 'lucide-react';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';
import EditMemberRoleDialog from './EditMemberRoleDialog';
import {
  MemberActionType,
  getApplicableMemberActions,
  getActionConfig,
} from '../config/memberActionsConfig';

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
  const [confirmDialogState, setConfirmDialogState] = useState<{
    open: boolean;
    action: MemberActionType | null;
    memberId: string | null;
  }>({ open: false, action: null, memberId: null });

  const { data: members, isLoading, isFetching, isError, refetch } = useMembers(householdId);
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

  const handleAction = (actionType: MemberActionType, memberId: string, isSuspended: boolean) => {
    const actionConfig = getActionConfig(actionType);

    // Handle conditional actions
    if (actionConfig.isConditional && !actionConfig.condition?.(isSuspended)) {
      return;
    }

    // Handle actions that require confirmation
    if (actionConfig.confirmRequired) {
      setConfirmDialogState({ open: true, action: actionType, memberId });
      return;
    }

    // Handle immediate actions
    switch (actionType) {
      case MemberActionType.CHANGE_ROLE:
        setSelectedMember(memberId);
        setEditDialogOpen(true);
        break;
      case MemberActionType.SUSPEND:
        handleSuspendMember(memberId);
        break;
      case MemberActionType.UNSUSPEND:
        handleUnsuspendMember(memberId);
        break;
      case MemberActionType.REMOVE:
        setMemberToRemove(memberId);
        setRemoveDialogOpen(true);
        break;
    }
  };

  const handleConfirmAction = async () => {
    const { action, memberId } = confirmDialogState;

    if (!action || !memberId) return;

    try {
      switch (action) {
        case MemberActionType.SUSPEND:
          await handleSuspendMember(memberId);
          break;
        case MemberActionType.REMOVE:
          setMemberToRemove(memberId);
          setRemoveDialogOpen(true);
          break;
      }
    } finally {
      setConfirmDialogState({ open: false, action: null, memberId: null });
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        <CardContent>
          <QueryBoundary
            isLoading={isLoading}
            isFetching={isFetching}
            isError={isError}
            data={members}
            onRetry={refetch}
            loadingMessage="Loading members..."
            errorTitle="Failed to load members"
            empty={{ icon: User, title: 'No members yet' }}
          >
            {(list) => (
              <div className="space-y-3">
                {list.map((member) => {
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
                            {member.isSuspended && <Badge variant="destructive">Suspended</Badge>}
                          </div>
                          <div className="text-sm text-muted-foreground">{member.user?.email}</div>
                        </div>
                        <div
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[member.role]}`}
                        >
                          <RoleIcon className="h-3.5 w-3.5" />
                          {member.role.replace('_', ' ')}
                        </div>
                      </div>

                      {isAdmin &&
                        !isOwner &&
                        (() => {
                          const applicableActions = getApplicableMemberActions(member.isSuspended);
                          const menuActions: MenuActionItem[] = applicableActions.map(
                            (actionType, index) => {
                              const actionConfig = getActionConfig(actionType);
                              const isDestructive =
                                actionType === MemberActionType.REMOVE ||
                                actionType === MemberActionType.SUSPEND;

                              return {
                                id: actionType,
                                icon: actionConfig.icon,
                                label: actionConfig.label,
                                onClick: () =>
                                  handleAction(actionType, member.id, member.isSuspended),
                                className: isDestructive
                                  ? 'text-destructive focus:text-destructive focus:bg-destructive/10'
                                  : '',
                                separator: isDestructive && index > 0 ? 'before' : undefined,
                              };
                            },
                          );

                          return (
                            <ConfigDrivenMenu
                              label="Actions"
                              actions={menuActions}
                              triggerAriaLabel={`Actions for ${member.user?.firstName} ${member.user?.lastName}`}
                            />
                          );
                        })()}
                    </div>
                  );
                })}
              </div>
            )}
          </QueryBoundary>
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
              Are you sure you want to remove this member from the household? This action cannot be
              undone.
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

      {/* Generic Action Confirmation Dialog */}
      {confirmDialogState.action && (
        <AlertDialog
          open={confirmDialogState.open}
          onOpenChange={(open) => {
            if (!open) {
              setConfirmDialogState({ open: false, action: null, memberId: null });
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {getActionConfig(confirmDialogState.action).confirmTitle}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {getActionConfig(confirmDialogState.action).confirmMessage}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmAction}
                className={
                  confirmDialogState.action === MemberActionType.REMOVE ||
                  confirmDialogState.action === MemberActionType.SUSPEND
                    ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                    : ''
                }
              >
                {getActionConfig(confirmDialogState.action).label}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
